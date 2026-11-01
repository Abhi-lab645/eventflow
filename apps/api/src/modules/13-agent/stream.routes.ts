import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { withTenantContext, AgentRunStatus, CommonStatus, MessageSenderType, RiskTier, type AgentRun } from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../core/identity.resolver";
import {
  ConversationService,
  ConversationLockedError,
  ConversationNotFoundError,
  ConversationAccessDeniedError,
  InvalidConversationOperationError,
} from "./conversation.service";
import { MessageService, type MessageWithDetails } from "./message.service";
import { AgentRuntime, agentRuntime } from "../../core/agent-runtime";
import { IdempotencyConflictError, IdempotencyService } from "../../core/idempotency.service";
import { TenantQuotaService } from "../../core/quota.service";
import { requireTrustedMutationOrigin } from "../../core/http-origin";

// =============================================================
// ZOD VALIDATION SCHEMAS
// =============================================================

export const StreamMessageInputSchema = z.object({
  content: z.string().trim().min(1, "Message content cannot be blank").max(10_000),
  replyToMessageId: z.string().uuid("Invalid replyToMessageId format").optional(),
  attachments: z.array(z.string().uuid("Invalid attachment fileId format")).optional(),
  agentType: z.string().trim().optional(),
  modelName: z.string().trim().optional(),
});

export type StreamMessageInput = z.infer<typeof StreamMessageInputSchema>;

// =============================================================
// SSE TYPED EVENT INTERFACES
// =============================================================

export type SseEventType =
  | "thought"
  | "plan_update"
  | "tool_call"
  | "ui_card"
  | "text_delta"
  | "context_update"
  | "done"
  | "error";

export interface SseThoughtPayload {
  thought: string;
  stepNumber?: number;
  agentType?: string;
  timestamp?: string;
}

export interface SsePlanStep {
  stepNumber: number;
  actionType: string;
  description: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED" | "SKIPPED" | "AWAITING_CONFIRMATION";
  toolName?: string;
}

export interface SsePlanUpdatePayload {
  planId?: string;
  goal?: string;
  planSummary?: string;
  status?: "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "FAILED" | "REVISED";
  steps: SsePlanStep[];
}

export interface SseToolCallPayload {
  toolName: string;
  callId?: string;
  status: "CALLING" | "EXECUTED" | "REQUIRES_CONFIRMATION" | "FAILED";
  riskTier?: "T0" | "T1" | "T2" | "T3";
  input?: Record<string, unknown>;
  output?: unknown;
  confirmationToken?: string;
  durationMs?: number;
}

export interface SseUiCardPayload {
  cardType: string;
  cardData: Record<string, unknown>;
  riskTier?: "T0" | "T1" | "T2" | "T3";
}

export interface SseTextDeltaPayload {
  delta: string;
  accumulated?: string;
}

export interface SseContextUpdatePayload {
  type: "context_update";
  conversationId: string;
  activeEvent: {
    id: string;
    title: string;
    slug?: string;
    status: string;
  } | null;
}

export interface SseDonePayload {
  agentRunId?: string;
  messageId?: string;
  userMessageId?: string;
  replayed?: boolean;
  totalTokens?: number;
  status: "COMPLETED" | "WAITING_CONFIRMATION" | "FAILED" | "CANCELLED";
  finalContent?: string;
  uiPayload?: unknown;
}

export interface SseErrorPayload {
  code: string;
  message: string;
}

// =============================================================
// SSE STREAM EMITTER HELPER
// =============================================================

export class SseStreamEmitter {
  private terminated = false;
  constructor(private readonly res: Response) {}

  /**
   * Emits agent reasoning / internal thought event.
   */
  sendThought(thought: string, options?: { stepNumber?: number; agentType?: string }): void {
    this.send("thought", {
      thought,
      stepNumber: options?.stepNumber,
      agentType: options?.agentType,
      timestamp: new Date().toISOString(),
    } satisfies SseThoughtPayload);
  }

  /**
   * Emits plan update event with step statuses.
   */
  sendPlanUpdate(plan: SsePlanUpdatePayload): void {
    this.send("plan_update", plan);
  }

  /**
   * Emits tool call execution or confirmation requirement event.
   */
  sendToolCall(toolCall: SseToolCallPayload): void {
    this.send("tool_call", toolCall);
  }

  /**
   * Emits structured interactive UI card event (Confirmation, Budget, Ticket).
   */
  sendUiCard(card: SseUiCardPayload): void {
    this.send("ui_card", card);
  }

  /**
   * Emits a text delta chunk for real-time text streaming.
   */
  sendTextDelta(delta: string, accumulated?: string): void {
    this.send("text_delta", { delta, accumulated } satisfies SseTextDeltaPayload);
  }

  /**
   * Emits conversation active context update event.
   */
  sendContextUpdate(context: SseContextUpdatePayload): void {
    this.send("context_update", context);
  }

  /**
   * Emits turn completion event.
   */
  sendDone(done: SseDonePayload): void {
    if (this.terminated) return;
    this.terminated = true;
    this.send("done", done);
  }

  /**
   * Emits error event before stream closure.
   */
  sendError(code: string, message: string): void {
    if (this.terminated) return;
    this.send("error", { code, message } satisfies SseErrorPayload);
  }

  sendHeartbeat(): void {
    if (!this.res.writableEnded && !this.res.destroyed && this.res.writableLength < 65_536) {
      this.res.write(": heartbeat\n\n");
    }
  }

  /**
   * Low-level helper to write standard SSE formatted messages:
   * event: <name>\n
   * data: <json>\n\n
   */
  send<T>(event: SseEventType, data: T): void {
    if (this.res.writableEnded || this.res.destroyed || this.res.writableLength > 65_536) return;
    this.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }
}

// =============================================================
// AGENT STREAM RUNNER INTERFACE & DEFAULT RUNNER
// =============================================================

export interface AgentStreamRunnerParams {
  principal: SessionPrincipal;
  conversationId: string;
  userMessage: MessageWithDetails;
  emitter: SseStreamEmitter;
  signal: AbortSignal;
  agentType?: string;
  modelName?: string;
  externalMessageId?: string;
}

export type AgentStreamRunner = (params: AgentStreamRunnerParams) => Promise<void>;

/**
 * The Prompt 26 stream simulator is only safe in tests or when an operator
 * explicitly opts into local development previews. Prompt 54 will replace it
 * with the real HTTP-to-AgentRuntime bridge.
 */
export function isSimulatedSseEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "test";
}

/**
 * Default agent streaming logic executing the agent turn:
 * - Emits thought, plan_update, tool_call, ui_card, text_delta, and done
 * - Persists assistant response as an AGENT message with optional uiPayload
 * - Updates AgentRun status in PostgreSQL
 */
export const defaultAgentStreamRunner: AgentStreamRunner = async ({
  principal,
  conversationId,
  userMessage,
  emitter,
  signal,
  agentType = "EVENT_OPERATIONS_SPECIALIST",
  modelName = "gemini-2.0-flash",
}) => {
  const startTime = Date.now();

  // 1. Create AgentRun record in database
  const agentRun = await withTenantContext(principal.universityId, (tx) => tx.agentRun.create({
    data: {
      universityId: principal.universityId,
      conversationId,
      actorUserId: principal.userId,
      actorMembershipId: principal.membershipId,
      triggerType: "USER_MESSAGE",
      agentType,
      modelName,
      status: AgentRunStatus.RUNNING,
      startedAt: new Date(),
    },
  }), { userId: principal.userId, membershipId: principal.membershipId });

  try {
    if (!isSimulatedSseEnabled()) {
      const message =
        "Interactive agent execution is unavailable until the secured runtime stream integration is enabled.";
      await withTenantContext(principal.universityId, (tx) => tx.agentRun.update({
        where: { id: agentRun.id },
        data: {
          status: AgentRunStatus.FAILED,
          errorMessage: message,
          executionTimeMs: Date.now() - startTime,
          completedAt: new Date(),
        },
      }), { userId: principal.userId, membershipId: principal.membershipId });
      emitter.sendError("AGENT_RUNTIME_UNAVAILABLE", message);
      emitter.sendDone({ agentRunId: agentRun.id, status: "FAILED" });
      return;
    }

    if (signal.aborted) return;

    // 2. Stream THOUGHT event
    emitter.sendThought(
      "Development simulation only: no domain operation, confirmation, or resource commitment is being executed.",
      { stepNumber: 1, agentType },
    );

    if (signal.aborted) return;

    // 3. Stream PLAN_UPDATE event
    const planSteps: SsePlanStep[] = [
      {
        stepNumber: 1,
        actionType: "INTENT_ANALYSIS",
        description: "Parse operational objectives and verify tenant permission boundaries",
        status: "COMPLETED",
      },
      {
        stepNumber: 2,
        actionType: "TOOL_SELECTION",
        description: "Select appropriate university domain tool and formulate execution payload",
        status: "RUNNING",
      },
      {
        stepNumber: 3,
        actionType: "RESPONSE_GENERATION",
        description: "Stream conversational synthesis and interactive card components",
        status: "PENDING",
      },
    ];

    emitter.sendPlanUpdate({
      planId: `plan-${agentRun.id.slice(0, 8)}`,
      goal: userMessage.content,
      planSummary: "Execute event operations workflow and synthesize structured recommendations",
      steps: planSteps,
    });

    if (signal.aborted) return;

    const lowerContent = userMessage.content.toLowerCase();
    let uiPayload: Record<string, unknown> | null = null;
    let finalStatus: SseDonePayload["status"] = "COMPLETED";

    // 4. Stream TOOL_CALL and UI_CARD if applicable
    if (
      lowerContent.includes("budget") ||
      lowerContent.includes("cost") ||
      lowerContent.includes("expense")
    ) {
      emitter.sendToolCall({
        toolName: "budget_calculate_allocation",
        callId: `call-bgt-${Date.now()}`,
        status: "EXECUTED",
        riskTier: "T0",
        input: { query: userMessage.content },
        output: { allocatedPaise: "10000000", spentPaise: "4200000", remainingPaise: "5800000" },
      });

      const budgetCard = MessageService.createBudgetCard({
        budgetId: "bgt-active",
        eventTitle: "Annual University Event",
        allocatedPaise: "10000000",
        spentPaise: "4200000",
        remainingPaise: "5800000",
      });
      uiPayload = budgetCard as Record<string, unknown>;

      emitter.sendUiCard({
        cardType: "BUDGET_CARD",
        cardData: budgetCard as Record<string, unknown>,
        riskTier: "T0",
      });
    } else if (
      lowerContent.includes("confirm") ||
      lowerContent.includes("reserve") ||
      lowerContent.includes("disburse")
    ) {
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      const confToken = `sec-tok-${agentRun.id.slice(0, 8)}-${Date.now()}`;

      emitter.sendToolCall({
        toolName: "reserve_venue_space",
        callId: `call-res-${Date.now()}`,
        status: "REQUIRES_CONFIRMATION",
        riskTier: "T2",
        input: { operation: "facility_reservation" },
        confirmationToken: confToken,
      });

      const confirmationCard = MessageService.createConfirmationCard({
        confirmationToken: confToken,
        riskTier: "T2",
        actionName: "reserve_venue_space",
        summary: {
          action: "Reserve Main Campus Auditorium",
          durationHours: 4,
          requestedBy: principal.fullName,
        },
        expiresAt,
      });
      uiPayload = confirmationCard as Record<string, unknown>;
      finalStatus = "WAITING_CONFIRMATION";

      emitter.sendUiCard({
        cardType: "CONFIRMATION_CARD",
        cardData: confirmationCard as Record<string, unknown>,
        riskTier: "T2",
      });
    } else if (
      lowerContent.includes("ticket") ||
      lowerContent.includes("registration") ||
      lowerContent.includes("qr")
    ) {
      emitter.sendToolCall({
        toolName: "tickets_issue_pass",
        callId: `call-tkt-${Date.now()}`,
        status: "EXECUTED",
        riskTier: "T1",
        input: { attendee: principal.fullName },
      });

      const ticketCard = MessageService.createTicketQrCard({
        ticketId: "tkt-001",
        ticketCode: "EF-PASS-8891",
        eventTitle: "University Summit 2026",
        attendeeName: principal.fullName,
        qrData: "eventflow://tickets/verify?code=EF-PASS-8891",
      });
      uiPayload = ticketCard as Record<string, unknown>;

      emitter.sendUiCard({
        cardType: "TICKET_QR_CARD",
        cardData: ticketCard as Record<string, unknown>,
        riskTier: "T1",
      });
    }

    if (signal.aborted) return;

    // 5. Stream TEXT_DELTA events
    const textChunks: string[] = [
      "Development simulation only — no event operation has been executed. ",
      "The displayed values are mock preview data and do not represent verified university records. ",
      "Enable the secured AgentRuntime stream integration before relying on operational results.",
    ];

    let accumulatedText = "";
    for (const chunk of textChunks) {
      if (signal.aborted) return;
      accumulatedText += chunk;
      emitter.sendTextDelta(chunk, accumulatedText);
    }

    // 6. Persist final AGENT message in conversation thread
    const tokensUsed = 125;
    const agentMessage = await MessageService.createAgentMessage(conversationId, accumulatedText, {
      uiPayload: uiPayload ? (uiPayload as any) : undefined,
      tokensUsed,
      universityId: principal.universityId,
      messageMetadata: {
        agentRunId: agentRun.id,
        agentType,
        modelName,
      },
    });

    // 7. Update AgentRun record in database
    await withTenantContext(principal.universityId, (tx) => tx.agentRun.update({
      where: { id: agentRun.id },
      data: {
        status:
          finalStatus === "WAITING_CONFIRMATION"
            ? AgentRunStatus.AWAITING_CONFIRMATION
            : AgentRunStatus.COMPLETED,
        totalTokens: tokensUsed,
        executionTimeMs: Date.now() - startTime,
        completedAt: new Date(),
      },
    }), { userId: principal.userId, membershipId: principal.membershipId });

    // 8. Stream DONE event
    emitter.sendDone({
      agentRunId: agentRun.id,
      messageId: agentMessage.id,
      totalTokens: tokensUsed,
      status: finalStatus,
      finalContent: accumulatedText,
      uiPayload: uiPayload ?? undefined,
    });
  } catch (err: any) {
    await withTenantContext(principal.universityId, (tx) => tx.agentRun.update({
      where: { id: agentRun.id },
      data: {
        status: AgentRunStatus.FAILED,
        errorMessage: err?.message || "Agent execution failed",
        executionTimeMs: Date.now() - startTime,
        completedAt: new Date(),
      },
    }), { userId: principal.userId, membershipId: principal.membershipId });

    emitter.sendError("AGENT_EXECUTION_ERROR", err?.message || "Execution encountered an error.");
    emitter.sendDone({
      agentRunId: agentRun.id,
      status: "FAILED",
    });
  }
};

/** A real runtime is the default outside the explicitly isolated legacy test simulator. */
export function createRuntimeStreamRunner(runtime: AgentRuntime): AgentStreamRunner {
  return async ({ principal, conversationId, userMessage, emitter, signal, externalMessageId }) => {
    await runtime.executeTurn(
      {
        principal,
        conversationId,
        userMessage: userMessage.content,
        userMessageId: userMessage.id,
        externalMessageId,
      },
      {
        signal,
        deadlineMs: runtime.getExecutionDeadlineMs(),
        eventSink: {
          sendThought: (_thought, options) => emitter.sendThought("Reviewing your request.", options),
          sendPlanUpdate: (plan) => emitter.sendPlanUpdate(plan),
          sendToolCall: (call) => emitter.sendToolCall({
            toolName: call.toolName,
            callId: call.callId,
            status: call.status,
            riskTier: call.riskTier,
            durationMs: call.durationMs,
          }),
          sendUiCard: (card) => emitter.sendUiCard(card),
          sendTextDelta: (delta, accumulated) => emitter.sendTextDelta(delta, accumulated),
          sendContextUpdate: (ctx) => emitter.sendContextUpdate(ctx),
          sendDone: (done) => emitter.sendDone(done.status === "FAILED"
            ? { ...done, finalContent: done.finalContent ?? "The assistant could not complete this request." }
            : done),
          sendError: (code, message) => emitter.sendError(code, message),
        },
      },
    );
  };
}

let activeAgentStreamRunner: AgentStreamRunner | undefined;
const liveAgentStreamRunner = createRuntimeStreamRunner(agentRuntime);

function selectedAgentStreamRunner(): AgentStreamRunner {
  return activeAgentStreamRunner ?? (isSimulatedSseEnabled() ? defaultAgentStreamRunner : liveAgentStreamRunner);
}

/**
 * Overrides the active agent stream runner (useful for dependency injection or testing).
 */
export function setAgentStreamRunner(runner: AgentStreamRunner): void {
  activeAgentStreamRunner = runner;
}

/**
 * Resets the agent stream runner back to default.
 */
export function resetAgentStreamRunner(): void {
  activeAgentStreamRunner = undefined;
}

// =============================================================
// STREAM ROUTE HANDLER
// =============================================================

const getParam = (param: string | string[] | undefined): string =>
  Array.isArray(param) ? (param[0] ?? "") : (param ?? "");

/**
 * Handler for POST /api/conversations/:id/stream
 */
export async function handleConversationStream(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const principal = (req as any).principal as SessionPrincipal;
    const conversationId = getParam(req.params.id);

    // 1. Validate conversationId format
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_REGEX.test(conversationId)) {
      throw new ConversationNotFoundError(conversationId);
    }

    // 2. Validate input body
    const parsed = StreamMessageInputSchema.parse(req.body);

    // 3. Verify conversation existence and caller access BEFORE opening SSE connection
    const conversation = await ConversationService.loadConversation(principal, conversationId);
    if (conversation.status !== CommonStatus.ACTIVE) {
      throw new InvalidConversationOperationError("The conversation is not active.");
    }

    // A client-generated key allows a disconnected client to reconcile a completed
    // turn without starting the protected operation a second time.
    const requestKey = req.header("Idempotency-Key");
    if (requestKey !== undefined) z.string().min(1).max(100).regex(/^[A-Za-z0-9._:-]+$/).parse(requestKey);
    const idempotencyKey = requestKey
      ? IdempotencyService.generateHttpKey(`stream:${conversationId}:${requestKey}`, principal.userId)
      : undefined;
    const scope = { universityId: principal.universityId, userId: principal.userId };
    const lock = idempotencyKey
      ? await IdempotencyService.acquireLock({
          idempotencyKey,
          requestPath: "/api/conversations/:id/stream",
          requestParams: {
            conversationId,
            content: parsed.content,
            ...(parsed.attachments ? { attachments: parsed.attachments } : {}),
            ...(parsed.replyToMessageId ? { replyToMessageId: parsed.replyToMessageId } : {}),
          },
          validateParams: true,
          ...scope,
        })
      : undefined;

    let userMessage: MessageWithDetails | undefined;
    let linkedRun: { id: string; status: AgentRunStatus } | null = null;
    try {
      if (lock?.status !== "CACHED") {
        const previousMessage = requestKey
          ? await withTenantContext(principal.universityId, (tx) => tx.message.findFirst({
              where: { conversationId, senderUserId: principal.userId, externalMessageId: requestKey },
              select: { id: true, content: true, messageMetadata: true },
            }), { userId: principal.userId, membershipId: principal.membershipId })
          : null;
        if (previousMessage && previousMessage.content !== parsed.content) {
          throw new IdempotencyConflictError(idempotencyKey!);
        }
        const linkedRunId = previousMessage?.messageMetadata &&
          typeof previousMessage.messageMetadata === "object" &&
          !Array.isArray(previousMessage.messageMetadata)
          ? (previousMessage.messageMetadata as Record<string, unknown>).agentRunId : undefined;
        if (linkedRunId !== undefined) {
          if (typeof linkedRunId !== "string") throw new IdempotencyConflictError(idempotencyKey!);
          linkedRun = await withTenantContext(principal.universityId, (tx) => tx.agentRun.findFirst({
            where: { id: linkedRunId, conversationId, actorUserId: principal.userId },
            select: { id: true, status: true },
          }), { userId: principal.userId, membershipId: principal.membershipId });
          if (!linkedRun) throw new IdempotencyConflictError(idempotencyKey!);
          if (linkedRun.status === AgentRunStatus.RUNNING || linkedRun.status === AgentRunStatus.PENDING) {
            throw new ConversationLockedError(undefined, conversationId);
          }
        } else {
          await TenantQuotaService.checkQuota({ universityId: principal.universityId });
          const activeRun = await withTenantContext(principal.universityId, (tx) =>
            tx.agentRun.findFirst({
              where: { conversationId, status: { in: [AgentRunStatus.RUNNING, AgentRunStatus.PENDING] } },
              select: { id: true },
            }), { userId: principal.userId, membershipId: principal.membershipId });
          if (activeRun) throw new ConversationLockedError(undefined, conversationId);
        }
        userMessage = previousMessage
          ? await MessageService.getMessage(previousMessage.id, scope)
          : await MessageService.createUserMessage(
              conversationId,
              parsed.content,
              principal,
              {
                replyToMessageId: parsed.replyToMessageId,
                attachments: parsed.attachments,
                externalMessageId: requestKey,
              },
            );
      }
    } catch (error) {
      if (idempotencyKey) await IdempotencyService.releaseLock(idempotencyKey, scope);
      throw error;
    }

    // 5. Open text/event-stream SSE connection
    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const emitter = new SseStreamEmitter(res);
    const abortController = new AbortController();
    const heartbeat = setInterval(() => emitter.sendHeartbeat(), 15_000);

    let terminal: SseDonePayload | undefined;
    try {
      if (lock?.status === "CACHED") {
        const cached = lock.cachedResponse as { agentRunId?: string; messageId?: string; userMessageId?: string; status?: SseDonePayload["status"] };
        emitter.sendDone({ agentRunId: cached.agentRunId, messageId: cached.messageId, userMessageId: cached.userMessageId, status: cached.status ?? "FAILED", replayed: true });
        return;
      }
      if (linkedRun) {
        const status: SseDonePayload["status"] = linkedRun.status === AgentRunStatus.COMPLETED
          ? "COMPLETED" : linkedRun.status === AgentRunStatus.AWAITING_CONFIRMATION
            ? "WAITING_CONFIRMATION" : linkedRun.status === AgentRunStatus.CANCELLED ? "CANCELLED" : "FAILED";
        const replay = { agentRunId: linkedRun.id, userMessageId: userMessage!.id, status, replayed: true };
        emitter.sendDone(replay);
        if (idempotencyKey) await IdempotencyService.commitResult({
          idempotencyKey, responseStatus: 200, responseBody: replay, ...scope,
        });
        return;
      }
      // 6. Execute streaming agent runner
      const originalSendDone = emitter.sendDone.bind(emitter);
      emitter.sendDone = (done) => {
        terminal = { ...done, userMessageId: userMessage!.id };
        originalSendDone(terminal);
      };
      await selectedAgentStreamRunner()({
        principal,
        conversationId,
        userMessage: userMessage!,
        emitter,
        signal: abortController.signal,
        agentType: parsed.agentType,
        modelName: parsed.modelName,
        externalMessageId: requestKey,
      });
      if (idempotencyKey) {
        await IdempotencyService.commitResult({
          idempotencyKey,
          responseStatus: 200,
          responseBody: {
            agentRunId: terminal?.agentRunId,
            messageId: terminal?.messageId,
            userMessageId: terminal?.userMessageId,
            status: terminal?.status ?? "FAILED",
          },
          ...scope,
        });
      }
    } catch (err: any) {
      if (idempotencyKey) {
        if (terminal) {
          await IdempotencyService.commitResult({ idempotencyKey, responseStatus: 200,
            responseBody: { agentRunId: terminal.agentRunId, messageId: terminal.messageId,
              userMessageId: terminal.userMessageId, status: terminal.status }, ...scope,
          }).catch(() => undefined);
        } else {
          await IdempotencyService.releaseLock(idempotencyKey, scope).catch(() => undefined);
        }
      }
      if (!res.writableEnded) {
        emitter.sendError("STREAM_EXECUTION_FAILED", "The assistant could not complete this request.");
        emitter.sendDone({ status: "FAILED" });
      }
    } finally {
      clearInterval(heartbeat);
      if (!res.writableEnded) {
        res.end();
      }
    }
  } catch (err) {
    next(err);
  }
}

// =============================================================
// STREAM ROUTER
// =============================================================

export function createStreamRouter(): Router {
  const router = Router();

  // Handles POST /:id/stream (when mounted on /api/conversations)
  router.post("/:id/stream", requireTrustedMutationOrigin, IdentityResolver.authMiddleware(), handleConversationStream);

  // Handles POST /conversations/:id/stream (when mounted on /api)
  router.post(
    "/conversations/:id/stream",
    requireTrustedMutationOrigin,
    IdentityResolver.authMiddleware(),
    handleConversationStream,
  );

  return router;
}

export const streamRouter = createStreamRouter();
export default streamRouter;
