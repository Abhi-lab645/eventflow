import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { ChannelType, withTenantContext } from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../core/identity.resolver";
import {
  ConversationService,
  ConversationNotFoundError,
  ConversationAccessDeniedError,
  InvalidConversationOperationError,
} from "./conversation.service";
import {
  MessageService,
  MessageNotFoundError,
  InvalidMessageInputError,
  DEFAULT_ROLLING_WINDOW_SIZE,
} from "./message.service";
import {
  AgentConfirmationService,
  ConfirmationError,
  ConfirmationNotFoundError,
  ConfirmationExpiredError,
  ConfirmationAlreadyDecidedError,
  ConfirmationPayloadTamperedError,
} from "../../core/confirmation.service";
import { toolRegistry } from "../../core/tool-registry";
import { handleConversationStream } from "./stream.routes";
import { requireTrustedMutationOrigin } from "../../core/http-origin";
import { AgentRuntime, agentRuntime } from "../../core/agent-runtime";
import {
  RunInspectorService,
  RunInspectorForbiddenError,
  RunInspectorNotFoundError,
  RunInspectorTenantMismatchError,
} from "./run-inspector.service";

let confirmationRuntime: AgentRuntime = agentRuntime;

/** Allows deterministic real-runtime HTTP integration tests. */
export function setConfirmationRuntime(runtime: AgentRuntime): void {
  confirmationRuntime = runtime;
}

export function resetConfirmationRuntime(): void {
  confirmationRuntime = agentRuntime;
}

// =============================================================
// ZOD VALIDATION SCHEMAS
// =============================================================

export const ListConversationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  search: z.string().optional(),
  channelType: z.nativeEnum(ChannelType).optional(),
  eventId: z.string().uuid("Invalid eventId format").optional(),
  isPinned: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export const CreateConversationInputSchema = z.object({
  title: z.string().trim().min(1, "Title cannot be empty").max(255).optional(),
  channelType: z.nativeEnum(ChannelType).optional(),
  eventId: z.string().uuid("Invalid eventId format").optional(),
  initialMessage: z.string().trim().min(1).optional(),
  externalChatId: z.string().trim().optional(),
});

export const ListMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  order: z.enum(["asc", "desc"]).default("asc"),
  window: z.union([z.enum(["true", "false"]), z.coerce.number().int().positive()]).optional(),
});

export const UpdateConversationContextInputSchema = z
  .object({
    eventId: z.string().uuid("Invalid eventId format").nullable().optional(),
    membershipId: z.string().uuid("Invalid membershipId format").optional(),
  })
  .refine((data) => data.eventId !== undefined || data.membershipId !== undefined, {
    message:
      "At least one of eventId or membershipId must be provided to update conversation context",
  });

export const DecideConfirmationInputSchema = z.object({
  decision: z.enum(["CONFIRM", "CONFIRMED", "REJECT", "REJECTED"], {
    errorMap: () => ({
      message: "Decision must be one of: CONFIRM, CONFIRMED, REJECT, REJECTED",
    }),
  }),
  reason: z.string().trim().optional(),
  remarks: z.string().trim().optional(),
});

export const PostMessageInputSchema = z.object({
  content: z.string().trim().min(1, "Message content cannot be blank"),
  replyToMessageId: z.string().uuid("Invalid replyToMessageId format").optional(),
  attachments: z.array(z.string().uuid("Invalid attachment fileId")).optional(),
});

const getParam = (param: string | string[] | undefined): string =>
  Array.isArray(param) ? (param[0] ?? "") : (param ?? "");

// =============================================================
// CONVERSATIONS ROUTER
// =============================================================

export function createConversationRouter(): Router {
  const router = Router();

  /**
   * GET /api/conversations
   * Lists conversation threads for the authenticated user, pinned first.
   */
  router.get(
    "/",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const query = ListConversationsQuerySchema.parse(req.query);

        const result = await ConversationService.listConversations(principal, {
          limit: query.limit,
          offset: query.offset,
          search: query.search,
          channelType: query.channelType,
          eventId: query.eventId,
          isPinned: query.isPinned,
        });

        res.status(200).json({
          status: "ok",
          items: result.items,
          total: result.total,
          limit: query.limit,
          offset: query.offset,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /api/conversations
   * Creates a new conversation thread with optional initial event context and message.
   */
  router.post(
    "/",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const input = CreateConversationInputSchema.parse(req.body);

        const conversation = await ConversationService.createConversation(principal, {
          title: input.title,
          channelType: input.channelType,
          eventId: input.eventId,
          initialMessage: input.initialMessage,
          externalChatId: input.externalChatId,
        });

        res.status(201).json({
          status: "ok",
          conversation,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /api/conversations/context/events
   * Lists available events for the authenticated user's university to link to conversations.
   */
  router.get(
    "/context/events",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const events = await withTenantContext(principal.universityId, (tx) => tx.event.findMany({
          where: {
            universityId: principal.universityId,
          },
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            startTime: true,
            endTime: true,
          },
          orderBy: { createdAt: "desc" },
          take: 50,
        }), { userId: principal.userId, membershipId: principal.membershipId });

        res.status(200).json({
          status: "ok",
          events,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /api/conversations/:id
   * Loads a specific conversation thread including participants and event context.
   */
  router.get(
    "/:id",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const conversationId = getParam(req.params.id);

        const conversation = await ConversationService.loadConversation(principal, conversationId);

        res.status(200).json({
          status: "ok",
          conversation,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /api/conversations/:id/messages
   * Retrieves messages for a conversation thread with pagination or rolling window context.
   */
  router.get(
    "/:id/messages",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const conversationId = getParam(req.params.id);

        // Verify caller access and conversation existence
        await ConversationService.loadConversation(principal, conversationId);

        const query = ListMessagesQuerySchema.parse(req.query);

        // If rolling window requested
        if (query.window !== undefined && query.window !== "false") {
          const windowSize =
            typeof query.window === "number" ? query.window : DEFAULT_ROLLING_WINDOW_SIZE;

          const windowResult = await MessageService.getRecentWindow(conversationId, windowSize, {
            universityId: principal.universityId,
            userId: principal.userId,
          });

          res.status(200).json({
            status: "ok",
            messages: windowResult.messages,
            rollingSummary: windowResult.rollingSummary,
            totalCount: windowResult.totalCount,
            hasMore: windowResult.hasMore,
            windowSize: windowResult.windowSize,
          });
          return;
        }

        // Standard paginated listing
        const result = await MessageService.listMessages(conversationId, {
          limit: query.limit,
          offset: query.offset,
          order: query.order,
          universityId: principal.universityId,
          userId: principal.userId,
        });

        res.status(200).json({
          status: "ok",
          items: result.items,
          total: result.total,
          limit: query.limit,
          offset: query.offset,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * GET /api/conversations/:id/messages/:messageId/run-inspector
   * Secure observability endpoint for authorized administrators and developers.
   * Inspects persisted AgentRun, tool execution JSON, exact latencies, tokens, and plan steps. (Prompt 55)
   */
  router.get(
    "/:id/messages/:messageId/run-inspector",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const conversationId = getParam(req.params.id);
        const messageId = getParam(req.params.messageId);

        const result = await RunInspectorService.inspectMessageRun({
          principal,
          conversationId,
          messageId,
        });

        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /api/conversations/:id/messages
   * Appends a new user message to the conversation thread.
   */
  router.post(
    "/:id/messages",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const conversationId = getParam(req.params.id);

        // Verify caller access and conversation existence
        await ConversationService.loadConversation(principal, conversationId);

        const input = PostMessageInputSchema.parse(req.body);

        const message = await MessageService.createUserMessage(
          conversationId,
          input.content,
          principal,
          {
            replyToMessageId: input.replyToMessageId,
            attachments: input.attachments,
          },
        );

        res.status(201).json({
          status: "ok",
          message,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * POST /api/conversations/:id/stream
   * Immediately saves user message, opens text/event-stream SSE connection,
   * and streams typed events: thought, plan_update, tool_call, ui_card, text_delta, and done.
   */
  router.post("/:id/stream", requireTrustedMutationOrigin, IdentityResolver.authMiddleware(), handleConversationStream);

  /**
   * PATCH /api/conversations/:id/context
   * Switches active event and/or active membership context on the conversation thread.
   */
  router.patch(
    "/:id/context",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const conversationId = getParam(req.params.id);
        const input = UpdateConversationContextInputSchema.parse(req.body);

        // Update active event context if provided
        if (input.eventId !== undefined) {
          await ConversationService.setEventId(principal, conversationId, input.eventId);
        }

        // Update active membership context if provided
        if (input.membershipId !== undefined) {
          await ConversationService.setActiveMembership(
            principal,
            conversationId,
            input.membershipId,
          );
        }

        // Reload fresh conversation details
        const updatedConversation = await ConversationService.loadConversation(
          principal,
          conversationId,
        );

        res.status(200).json({
          status: "ok",
          message: "Conversation context updated successfully",
          conversation: updatedConversation,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  /**
   * PATCH /api/conversations/:id/pin
   * Toggles or sets isPinned status on the conversation thread.
   */
  router.patch(
    "/:id/pin",
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const conversationId = getParam(req.params.id);
        const isPinned = req.body?.isPinned !== undefined ? Boolean(req.body.isPinned) : true;

        const conversation = await ConversationService.pinConversation(
          principal,
          conversationId,
          isPinned,
        );

        res.status(200).json({
          status: "ok",
          conversation,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

// =============================================================
// CONFIRMATIONS ROUTER
// =============================================================

export function createConfirmationRouter(): Router {
  const router = Router();

  /**
   * POST /api/confirmations/:token/decide
   * Confirms (executing underlying tool transaction) or Rejects a pending T2/T3 agent confirmation card.
   */
  router.post(
    "/:token/decide",
    requireTrustedMutationOrigin,
    IdentityResolver.authMiddleware(),
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const principal = (req as any).principal as SessionPrincipal;
        const token = getParam(req.params.token);
        const input = DecideConfirmationInputSchema.parse(req.body);

        const normalizedDecision: "CONFIRM" | "REJECT" =
          input.decision === "CONFIRM" || input.decision === "CONFIRMED" ? "CONFIRM" : "REJECT";

        const remarks = input.remarks || input.reason;

        const result = await AgentConfirmationService.verifyAndExecuteConfirmation(
          principal,
          token,
          normalizedDecision,
          {
            remarks,
            executor: async (tx, payload, confirmation) => {
              // If a specialist tool handler is registered in ToolRegistry, execute it inside the transaction
              const tool = toolRegistry.get(confirmation.toolName);
              if (tool) {
                if (confirmation.toolName === "invite_user" || confirmation.toolName === "assign_role") {
                  const execution = await toolRegistry.execute({
                    name: confirmation.toolName,
                    principal,
                    input: payload,
                    confirmationToken: token,
                    agentRunId: confirmation.agentRunId,
                    conversationId: confirmation.conversationId,
                    stepId: confirmation.stepId ?? undefined,
                    tx,
                    skipIdempotency: true,
                    suppressEvidence: true,
                  });
                  if (execution.status !== "SUCCESS") throw new Error("Confirmed tool did not execute.");
                  return execution.data;
                }
                return await tool.execute(principal, payload, tx);
              }
              return undefined;
            },
          },
        );

        // Legacy confirmations without a plan step retain their established JSON
        // contract. A runtime-generated step continues from persisted evidence.
        // Replayed decisions must never start a second continuation.
        let recovery;
        if (normalizedDecision === "CONFIRM" && result.confirmation.stepId && !result.isCached) {
          try {
            recovery = await confirmationRuntime.resumeRun(result.agentRunId, {
              callerPrincipal: principal,
              staleThresholdMs: 0,
            });
          } catch {
            // The mutation has already committed. The run remains durable for
            // recovery; a provider error must not turn approval into a replay.
            recovery = { recoveryOutcome: "continuation_failed" };
          }
        }

        res.status(200).json({
          status: "ok",
          decision: normalizedDecision,
          isSuccess: result.isSuccess,
          confirmation: result.confirmation,
          toolExecution: result.toolExecution,
          recovery,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  return router;
}

// =============================================================
// UNIFIED AGENT / CONVERSATION ROOT ROUTER
// =============================================================

export function createConversationRoutes(): Router {
  const rootRouter = Router();
  const convRouter = createConversationRouter();
  const confRouter = createConfirmationRouter();

  rootRouter.use("/conversations", convRouter);
  rootRouter.use("/confirmations", confRouter);

  return rootRouter;
}

export const conversationRouter = createConversationRouter();
export const confirmationRouter = createConfirmationRouter();
export const conversationRoutes = createConversationRoutes();

export default conversationRoutes;
