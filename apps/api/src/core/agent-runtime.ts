import crypto from "node:crypto";
import pino from "pino";
import {
  createScopedTenantClient,
  withTenantContext,
  withWorkerDiscovery,
  Prisma,
  AgentRunStatus,
  PlanStatus,
  StepStatus,
  RiskTier,
  AgentRunTriggerType,
  MembershipStatus,
  ActorType,
  ConfirmationStatus,
  MessageSenderType,
  type AgentRun,
  type AgentPlan,
  type AgentPlanStep,
  type ToolExecution,
  type AgentConfirmation,
} from "@eventflow/db";
import {
  type SessionPrincipal,
  IdentityResolver,
  MembershipInactiveError,
  UserInactiveError,
  AuthenticationError,
} from "./identity.resolver";
import {
  toolRegistry as defaultToolRegistry,
  ToolRegistry,
  ToolNotFoundError,
  ToolInputValidationError,
  ToolExecutionFailedError,
} from "./tool-registry";
import {
  specialistRegistry as defaultSpecialistRegistry,
  SpecialistRegistry,
} from "../specialists/specialist.registry";
import {
  contextBuilder as defaultContextBuilder,
  ContextBuilder,
  wrapUntrustedData,
} from "./context-builder";
import { IntentRouter } from "./intent-router";
import {
  llmGateway as defaultLlmGateway,
  type ILlmGateway,
} from "./llm-gateway";
import {
  TenantQuotaService,
  TenantQuotaExceededError,
} from "./quota.service";
import {
  MessageService,
  type MessageWithDetails,
} from "../modules/13-agent/message.service";
import {
  ConversationService,
  ConversationNotFoundError,
  ConversationAccessDeniedError,
} from "../modules/13-agent/conversation.service";
import { sanitizeAuditJson } from "./audit.service";
import type { EntityResolutionResult } from "./entity-resolver";
import { LlmGatewayError, publicLlmFailure } from "./llm/errors";

function resolutionQuestion(result: Exclude<EntityResolutionResult, { status: "RESOLVED" }>): string {
  if (result.status === "INVALID_REFERENCE") return result.message;
  const choices = result.status === "AMBIGUOUS" ? result.candidates : result.suggestions;
  if (!choices.length) return result.status === "NOT_FOUND" ? result.message : "Please provide a more specific entity reference.";
  const lines = choices.slice(0, 8).map((choice, index) => {
    const details = Object.entries(choice.metadata).filter(([, value]) => value).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(", ");
    return `${index + 1}. ${JSON.stringify(choice.label)}${details ? ` (${details})` : ""} [${choice.id}]`;
  });
  return `${result.status === "AMBIGUOUS" ? "Which one did you mean?" : "No exact match. Did you mean one of these?"}\n${lines.join("\n")}${result.hasMore ? "\nMore matches exist; narrow the reference." : ""}`;
}

function appendRecoveredToolCall(
  messages: LlmMessage[],
  stepId: string,
  toolName: string,
  inputParams: Prisma.JsonValue,
): string {
  const id = `recovered_${stepId}`;
  const argumentsValue = inputParams && typeof inputParams === "object" && !Array.isArray(inputParams)
    ? inputParams as Record<string, unknown>
    : {};
  messages.push({
    role: "assistant",
    content: "",
    toolCalls: [{ id, name: toolName, arguments: argumentsValue }],
  });
  return id;
}

import {
  AgentConfirmationService,
  ConfirmationPayloadTamperedError,
} from "./confirmation.service";
import type { LlmMessage } from "./llm/types";
import type { SpecialistId } from "../specialists/specialist.types";
import {
  type AgentTurnInput,
  type AgentExecutionOptions,
  type AgentTurnResult,
  type AgentTurnTokenUsage,
  type AgentEventSink,
  type SsePlanStep,
  type AgentResumeOptions,
  type AgentRecoveryResult,
  type RecoveryOutcome,
  AgentTurnInputSchema,
  AgentRuntimeError,
  ExecutionTimeoutError,
  StepLimitExceededError,
  AgentRunCancelledError,
  AgentRunAlreadyActiveError,
  AgentRunNotFoundError,
  RecoveryOwnershipConflictError,
  UncertainSideEffectError,
} from "./agent-runtime.types";

const logger = pino({
  name: "agent-runtime",
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
});

// =============================================================
// CONSTANTS & SAFETY LIMITS
// =============================================================

export const DEFAULT_MAX_STEPS = 8;
export const MAX_EXECUTION_DEADLINE_MS = 45_000; // 45 seconds strict wall-clock
export const STALE_RUN_TIMEOUT_MS = 45_000; // After 45s without heartbeat, an active run is considered stale

/**
 * Resolves the effective execution deadline for an agent turn.
 * Preserves the strict 45-second default across remote providers and production profiles.
 * Allows a bounded extension (up to 120,000ms) for local Ollama development when configured
 * via OLLAMA_RUN_TIMEOUT_MS.
 */
export function resolveExecutionDeadlineMs(
  providerId?: string,
  requestedDeadlineMs?: number,
): number {
  const isLocalOllama = providerId === "ollama";
  const rawOllamaTimeout = process.env.OLLAMA_RUN_TIMEOUT_MS;
  const envOllamaTimeout = rawOllamaTimeout ? Number(rawOllamaTimeout) : undefined;

  const ceilingMs =
    isLocalOllama && envOllamaTimeout && Number.isFinite(envOllamaTimeout) && envOllamaTimeout > 0
      ? Math.min(Math.max(envOllamaTimeout, MAX_EXECUTION_DEADLINE_MS), 120_000)
      : MAX_EXECUTION_DEADLINE_MS;

  if (requestedDeadlineMs && requestedDeadlineMs > 0) {
    return Math.min(requestedDeadlineMs, ceilingMs);
  }
  return ceilingMs;
}

export interface AgentRuntimeDependencies {
  llmGateway?: ILlmGateway;
  intentRouter?: IntentRouter;
  contextBuilder?: ContextBuilder;
  toolRegistry?: ToolRegistry;
  specialistRegistry?: SpecialistRegistry;
  quotaService?: typeof TenantQuotaService;
  messageService?: typeof MessageService;
}

// =============================================================
// AGENT RUNTIME IMPLEMENTATION
// =============================================================

/**
 * EventFlow Central AgentRuntime.
 * Orchestrates persistent Plan-and-Execute + ReAct reasoning loop:
 * Authenticated Actor -> IntentRouter (FAST) -> SpecialistRegistry -> ContextBuilder ->
 * AgentPlan -> LlmGateway (REASONING) -> ToolRegistry -> PolicyEngine ->
 * Domain Execution / Confirmation Gate -> Observation -> Assistant Response.
 */
export class AgentRuntime {
  private readonly gateway: ILlmGateway;
  private readonly intentRouter: IntentRouter;
  private readonly contextBuilder: ContextBuilder;
  private readonly tools: ToolRegistry;
  private readonly specialists: SpecialistRegistry;
  private readonly quotaService: typeof TenantQuotaService;
  private readonly messageService: typeof MessageService;

  constructor(deps?: AgentRuntimeDependencies) {
    this.gateway = deps?.llmGateway ?? defaultLlmGateway;
    this.specialists = deps?.specialistRegistry ?? defaultSpecialistRegistry;
    this.tools = deps?.toolRegistry ?? defaultToolRegistry;
    this.contextBuilder =
      deps?.contextBuilder ??
      new ContextBuilder({
        toolRegistry: this.tools,
        specialistRegistry: this.specialists,
      });
    this.intentRouter =
      deps?.intentRouter ??
      new IntentRouter({
        llmGateway: this.gateway,
        specialistRegistry: this.specialists,
        toolRegistry: this.tools,
      });
    this.quotaService = deps?.quotaService ?? TenantQuotaService;
    this.messageService = deps?.messageService ?? MessageService;
  }

  /**
   * Agent orchestration is intentionally not one long database transaction:
   * LLM calls and human confirmation waits may last longer than a safe DB
   * transaction. Each persistence operation therefore gets a fresh, short
   * tenant-scoped transaction through this facade.
   */
  private scopedClient(principal: SessionPrincipal, eventId?: string): Prisma.TransactionClient {
    return createScopedTenantClient({
      universityId: principal.universityId,
      userId: principal.userId,
      membershipId: principal.membershipId,
      eventId,
    });
  }

  /**
   * Returns the active execution deadline ceiling for this runtime instance.
   */
  public getExecutionDeadlineMs(requestedDeadlineMs?: number): number {
    return resolveExecutionDeadlineMs(this.gateway.getProviderId(), requestedDeadlineMs);
  }

  /**
   * Executes an authorized agent conversation turn.
   */
  public async executeTurn(
    input: AgentTurnInput,
    options?: AgentExecutionOptions,
  ): Promise<AgentTurnResult> {
    const startTime = Date.now();
    const correlationId = options?.correlationId ?? crypto.randomUUID();
    const maxSteps = Math.min(options?.maxSteps ?? DEFAULT_MAX_STEPS, DEFAULT_MAX_STEPS);
    const deadlineMs = this.getExecutionDeadlineMs(options?.deadlineMs);
    const deadline = startTime + deadlineMs;
    const signal = options?.signal;
    const eventSink = options?.eventSink;

    // Helper: Monotonic deadline & abort guard
    const assertWithinDeadline = (operationName: string) => {
      if (signal?.aborted) {
        throw new AgentRunCancelledError(`Agent execution cancelled before ${operationName}.`);
      }
      if (Date.now() > deadline) {
        throw new ExecutionTimeoutError(
          `Agent execution exceeded active ${deadlineMs}ms wall-clock deadline during ${operationName}.`,
        );
      }
    };

    // 1. Strict Input & Identity Validation
    const parsedInput = AgentTurnInputSchema.parse(input);
    const principal = input.principal;

    if (!principal || !principal.userId || !principal.universityId || !principal.membershipId) {
      throw new AgentRuntimeError("A verified server-side SessionPrincipal is required.");
    }

    if (principal.membershipStatus !== MembershipStatus.ACTIVE) {
      throw new MembershipInactiveError(principal.membershipStatus);
    }

    assertWithinDeadline("input validation");

    // 2. Conversation Ownership & Tenant Isolation
    const conversation = await this.scopedClient(principal).conversation.findUnique({
      where: { id: parsedInput.conversationId },
    });

    if (!conversation) {
      throw new ConversationNotFoundError(parsedInput.conversationId);
    }

    if (conversation.universityId !== principal.universityId) {
      throw new ConversationAccessDeniedError(
        parsedInput.conversationId,
        principal.userId,
      );
    }

    // 3. Conversation Run Serialization / Busy Check (Section 7)
    const activeRuns = await this.scopedClient(principal).agentRun.findMany({
      where: {
        conversationId: parsedInput.conversationId,
        status: { in: [AgentRunStatus.RUNNING, AgentRunStatus.PENDING] },
      },
      orderBy: { createdAt: "desc" },
    });

    const now = Date.now();
    for (const activeRun of activeRuns) {
      const lastHeartbeat = activeRun.heartbeatAt ? activeRun.heartbeatAt.getTime() : activeRun.startedAt?.getTime() ?? activeRun.createdAt.getTime();
      const activeStaleThresholdMs = Math.max(STALE_RUN_TIMEOUT_MS, deadlineMs);
      if (now - lastHeartbeat <= activeStaleThresholdMs) {
        // Active run currently running
        throw new AgentRunAlreadyActiveError(parsedInput.conversationId);
      } else {
        // Stale run recovery: mark as FAILED so thread is unblocked
        await this.scopedClient(principal).agentRun.update({
          where: { id: activeRun.id },
          data: {
            status: AgentRunStatus.FAILED,
            errorMessage: "Timed out or stale active execution cleared.",
            completedAt: new Date(),
          },
        });
      }
    }

    // 4. Ensure User Message is Persisted
    let userMsgId = input.userMessageId;
    if (!userMsgId) {
      // Check if the latest message is already this user's message
      const latestMsg = await this.scopedClient(principal).message.findFirst({
        where: { conversationId: parsedInput.conversationId },
        orderBy: { createdAt: "desc" },
      });

      if (
        latestMsg &&
        latestMsg.senderUserId === principal.userId &&
        latestMsg.content === input.userMessage
      ) {
        userMsgId = latestMsg.id;
      } else {
        const createdMsg = await this.messageService.createUserMessage(
          parsedInput.conversationId,
          input.userMessage,
          principal,
          {
            externalMessageId: input.externalMessageId,
            attachments: input.attachments,
          },
        );
        userMsgId = createdMsg.id;
      }
    }

    // 5. Tenant Quota Pre-check
    await this.quotaService.checkQuota({ universityId: principal.universityId });

    assertWithinDeadline("quota verification");

    // 6. Create AgentRun Record (Section 6)
    let agentRun: AgentRun | undefined;
    try {
      agentRun = await withTenantContext(principal.universityId, async (tx) => {
        await ConversationService.acquireLockOrThrow(tx, parsedInput.conversationId);
        const competingRun = await tx.agentRun.findFirst({
          where: {
            conversationId: parsedInput.conversationId,
            status: { in: [AgentRunStatus.RUNNING, AgentRunStatus.PENDING] },
          },
          select: { id: true },
        });
        if (competingRun) throw new AgentRunAlreadyActiveError(parsedInput.conversationId);
        const createdRun = await tx.agentRun.create({
          data: {
            universityId: principal.universityId,
            conversationId: parsedInput.conversationId,
            actorUserId: principal.userId,
            actorMembershipId: principal.membershipId,
            triggerType: AgentRunTriggerType.USER_MESSAGE,
            agentType: options?.forceSpecialistId ?? "planner",
            modelName: this.gateway.getModelName("REASONING"),
            promptVersion: typeof this.gateway.getProviderId === "function" ? `${this.gateway.getProviderId()}:v1.0` : "default:v1.0",
            status: AgentRunStatus.RUNNING,
            startedAt: new Date(),
            heartbeatAt: new Date(),
          },
        });
        if (userMsgId) {
          const message = await tx.message.findFirst({
            where: { id: userMsgId, conversationId: parsedInput.conversationId,
              senderUserId: principal.userId, senderType: MessageSenderType.USER },
            select: { id: true, messageMetadata: true },
          });
          if (!message) throw new AgentRuntimeError("The user message is no longer available for this run.");
          const metadata = message.messageMetadata;
          const fields = metadata && typeof metadata === "object" && !Array.isArray(metadata)
            ? metadata as Record<string, unknown> : {};
          await tx.message.update({
            where: { id: message.id },
            data: { messageMetadata: { ...fields, agentRunId: createdRun.id } as Prisma.InputJsonValue },
          });
        }
        return createdRun;
      }, { userId: principal.userId, membershipId: principal.membershipId });
    } catch (err: any) {
      logger.error({ err, conversationId: parsedInput.conversationId }, "Failed to create AgentRun record.");
      throw new AgentRuntimeError(`Failed to persist AgentRun: ${err.message}`);
    }

    let plan: AgentPlan | undefined;
    let finalAssistantText = "";
    let finalUiPayload: any = null;
    let pausedForConfirmation = false;
    let confirmationId: string | undefined = undefined;
    let confirmationToken: string | undefined = undefined;
    let stepCount = 0;
    const planStepsCache: SsePlanStep[] = [];
    const totalUsage: AgentTurnTokenUsage = {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };

    try {
      // 7. Intent Routing via FAST Model (Section 8)
      assertWithinDeadline("intent routing");
      const intentResult = await this.intentRouter.route(
        {
          message: input.userMessage,
          conversationId: parsedInput.conversationId,
          context: {
            activeUniversityId: principal.universityId,
            activeMembershipId: principal.membershipId,
            activeEventId: conversation.eventId,
            principal,
          },
        },
        {
          signal,
          correlationId,
          timeoutMs: Math.max(1000, deadline - Date.now()),
        },
      );

      // LlmGateway settles actual provider-reported usage; the runtime only aggregates it.
      if (intentResult.modelUsage) {
        totalUsage.promptTokens += intentResult.modelUsage.promptTokens ?? 0;
        totalUsage.completionTokens += intentResult.modelUsage.completionTokens ?? 0;
        totalUsage.totalTokens += intentResult.modelUsage.totalTokens ??
          (intentResult.modelUsage.promptTokens ?? 0) + (intentResult.modelUsage.completionTokens ?? 0);
      }

      const specialistIds: SpecialistId[] = [];
      let routeIntent: string | undefined;
      let routeSummary: string | undefined;

      if (intentResult.status === "routed") {
        specialistIds.push(intentResult.primarySpecialist);
        if (intentResult.secondarySpecialist) {
          specialistIds.push(intentResult.secondarySpecialist);
        }
        routeIntent = intentResult.intent;
        routeSummary = `Interpreted intent: ${intentResult.intent}`;
      } else if (intentResult.status === "needs_clarification") {
        specialistIds.push("planner");
        routeIntent = intentResult.intent ?? "Request needs clarification";
        routeSummary = intentResult.clarificationQuestion;
      } else {
        specialistIds.push("planner");
        routeIntent = "Request processing";
        routeSummary = intentResult.errorMessage;
      }

      const primarySpecialist =
        options?.forceSpecialistId ?? specialistIds[0] ?? "planner";

      // Update AgentRun agentType
      await this.scopedClient(principal).agentRun.update({
        where: { id: agentRun.id },
        data: {
          agentType: primarySpecialist,
          heartbeatAt: new Date(),
        },
      });

      // Emit safe thought event
      eventSink?.sendThought?.(
        routeSummary ?? "Analyzed request intent and prepared assistance plan.",
        { stepNumber: 1, agentType: primarySpecialist },
      );

      // 8. Context Assembly via ContextBuilder (Section 9)
      assertWithinDeadline("context assembly");
      const builtContext = await this.contextBuilder.buildContext({
        conversationId: parsedInput.conversationId,
        currentUserMessage: input.userMessage,
        principal,
        specialistIds: options?.forceSpecialistId
          ? [options.forceSpecialistId]
          : specialistIds,
        selectedToolNames: intentResult.toolNames,
        modelSlot: "REASONING",
        correlationId,
      });

      // 9. Create AgentPlan Record (Section 10)
      plan = await this.scopedClient(principal).agentPlan.create({
        data: {
          agentRunId: agentRun.id,
          goal: input.userMessage.slice(0, 500),
          planSummary: routeIntent || "Execute user request with authorized tools",
          status: PlanStatus.IN_PROGRESS,
        },
      });

      // Emit initial plan update
      eventSink?.sendPlanUpdate?.({
        planId: plan.id,
        goal: plan.goal,
        planSummary: plan.planSummary ?? undefined,
        steps: [],
      });

      // 10. ReAct Reasoning Loop (Section 12, 13, 14)
      const toolObservations: LlmMessage[] = [];
      let isLoopTerminated = false;
      let loopIteration = 0;
      const MAX_REACT_LOOPS = 10;

      while (!isLoopTerminated && loopIteration < MAX_REACT_LOOPS) {
        loopIteration++;
        assertWithinDeadline(`reasoning iteration ${loopIteration}`);

        // Update heartbeat
        await this.scopedClient(principal).agentRun.update({
          where: { id: agentRun.id },
          data: { heartbeatAt: new Date() },
        });

        // Check quota before REASONING call
        await this.quotaService.checkQuota({ universityId: principal.universityId });

        // Prepare messages with bounded observations
        const currentMessages: LlmMessage[] = [
          ...builtContext.messages,
          ...toolObservations,
        ];

        // Call LlmGateway (REASONING slot)
        const remainingTimeMs = Math.max(1000, deadline - Date.now());
        const llmResponse = await this.gateway.generate(
          {
            slot: "REASONING",
            systemInstruction: builtContext.systemInstruction,
            messages: currentMessages,
            tools: builtContext.toolDeclarations,
            temperature: 0.2,
            tenantContext: {
              universityId: principal.universityId,
              agentRunId: agentRun.id,
              actorUserId: principal.userId,
              actorMembershipId: principal.membershipId,
            },
            correlationId,
          },
          {
            signal,
            timeoutMs: remainingTimeMs,
          },
        );

        // Accumulate usage
        const pTokens = llmResponse.usage.promptTokens ?? 0;
        const cTokens = llmResponse.usage.completionTokens ?? 0;
        const tTokens = llmResponse.usage.totalTokens ?? pTokens + cTokens;
        totalUsage.promptTokens += pTokens;
        totalUsage.completionTokens += cTokens;
        totalUsage.totalTokens += tTokens;

        // Emit safe thought if provided
        if (llmResponse.publicSummary) {
          eventSink?.sendThought?.(llmResponse.publicSummary, {
            stepNumber: stepCount + 1,
            agentType: primarySpecialist,
          });
        }

        // Case A: No tool calls proposed (Direct Answer)
        if (!llmResponse.toolCalls || llmResponse.toolCalls.length === 0) {
          finalAssistantText = llmResponse.text || "I have completed your request.";
          eventSink?.sendTextDelta?.(finalAssistantText);
          isLoopTerminated = true;
          break;
        }

        // Case B: One or more tool calls proposed
        toolObservations.push({
          role: "assistant",
          content: llmResponse.text,
          toolCalls: llmResponse.toolCalls,
        });
        for (const toolCall of llmResponse.toolCalls) {
          // Check 8-step budget (Section 13)
          if (stepCount >= maxSteps) {
            logger.warn(
              { agentRunId: agentRun.id, stepCount, maxSteps },
              "8-step tool execution limit reached. Halting further tool attempts.",
            );
            eventSink?.sendThought?.(
              "Reached the 8-step safety limit. Summarizing completed actions.",
              { stepNumber: stepCount, agentType: primarySpecialist },
            );
            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({
                error: "Execution limit reached: maximum 8 tool steps allowed per run.",
              }),
            });
            isLoopTerminated = true;
            break;
          }

          stepCount++;
          const currentStepNumber = stepCount;

          // Create AgentPlanStep row in DB (Section 11)
          const planStep = await this.scopedClient(principal).agentPlanStep.create({
            data: {
              agentPlanId: plan.id,
              stepNumber: currentStepNumber,
              actionType: toolCall.name.slice(0, 100),
              description: `Execute ${toolCall.name}`,
              inputParams: (sanitizeAuditJson(toolCall.arguments) as Prisma.InputJsonValue) ?? {},
              status: StepStatus.RUNNING,
            },
          });

          // Update Plan Cache & Emit plan_update
          const cacheItem: SsePlanStep = {
            stepNumber: currentStepNumber,
            actionType: toolCall.name,
            description: `Execute ${toolCall.name}`,
            status: "RUNNING",
            toolName: toolCall.name,
          };
          planStepsCache.push(cacheItem);

          eventSink?.sendPlanUpdate?.({
            planId: plan.id,
            goal: plan.goal,
            steps: [...planStepsCache],
          });

          // Emit tool_call start event
          eventSink?.sendToolCall?.({
            toolName: toolCall.name,
            callId: toolCall.id,
            status: "CALLING",
            input: toolCall.arguments,
          });

          assertWithinDeadline(`tool execution ${toolCall.name}`);

          // Validate Tool against ToolRegistry
          const toolDef = this.tools.get(toolCall.name);
          if (!toolDef) {
            // Unregistered / Unknown tool
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.FAILED,
                executedAt: new Date(),
                outputResult: { error: `Tool '${toolCall.name}' is not recognized or registered.` },
              },
            });

            // Record failed ToolExecution in DB
            try {
              await this.scopedClient(principal).toolExecution.create({
                data: {
                  universityId: principal.universityId,
                  agentRunId: agentRun.id,
                  stepId: planStep.id,
                  idempotencyKey: `tool:fail:${agentRun.id}:${currentStepNumber}:${toolCall.name}:${Date.now()}`.slice(0, 255),
                  toolName: toolCall.name.slice(0, 100),
                  riskTier: RiskTier.T0,
                  toolInput: (sanitizeAuditJson(toolCall.arguments) as Prisma.InputJsonValue) ?? {},
                  toolOutput: Prisma.JsonNull,
                  isSuccess: false,
                  errorCode: "TOOL_NOT_FOUND",
                  durationMs: 0,
                },
              });
            } catch (teErr) {
              logger.warn({ teErr }, "Failed to record toolExecution row for unknown tool.");
            }

            cacheItem.status = "FAILED";
            eventSink?.sendPlanUpdate?.({
              planId: plan.id,
              goal: plan.goal,
              steps: [...planStepsCache],
            });

            eventSink?.sendToolCall?.({
              toolName: toolCall.name,
              callId: toolCall.id,
              status: "FAILED",
              output: { error: `Tool '${toolCall.name}' not found.` },
            });

            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({
                error: `Tool '${toolCall.name}' is not recognized. Please use only available authorized tools.`,
              }),
            });
            continue;
          }

          // Check Human-Only Governance Rule (Rule D6, Section 21)
          if (toolDef.isHumanOnly) {
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.FAILED,
                executedAt: new Date(),
                outputResult: { error: `Policy Denial: Action '${toolCall.name}' is reserved exclusively for human decision-makers.` },
              },
            });

            try {
              await this.scopedClient(principal).toolExecution.create({
                data: {
                  universityId: principal.universityId,
                  agentRunId: agentRun.id,
                  stepId: planStep.id,
                  idempotencyKey: `tool:fail:${agentRun.id}:${currentStepNumber}:${toolCall.name}:${Date.now()}`.slice(0, 255),
                  toolName: toolCall.name.slice(0, 100),
                  riskTier: toolDef.riskTier,
                  toolInput: (sanitizeAuditJson(toolCall.arguments) as Prisma.InputJsonValue) ?? {},
                  toolOutput: Prisma.JsonNull,
                  isSuccess: false,
                  errorCode: "POLICY_HUMAN_ONLY_ACTION",
                  durationMs: 0,
                },
              });
            } catch (teErr) {
              logger.warn({ teErr }, "Failed to record toolExecution row for human-only action.");
            }

            cacheItem.status = "FAILED";
            eventSink?.sendPlanUpdate?.({
              planId: plan.id,
              goal: plan.goal,
              steps: [...planStepsCache],
            });

            eventSink?.sendToolCall?.({
              toolName: toolCall.name,
              callId: toolCall.id,
              status: "FAILED",
              output: { error: "Action reserved for human governance." },
            });

            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({
                error: `Policy Denial: Action '${toolCall.name}' is reserved exclusively for human decision-makers. AI agents cannot perform approval decisions autonomously.`,
              }),
            });
            continue;
          }

          // Execute Tool via ToolRegistry
          try {
            const execResult = await this.tools.execute({
              name: toolCall.name,
              principal,
              input: toolCall.arguments,
              agentRunId: agentRun.id,
              conversationId: parsedInput.conversationId,
              stepId: planStep.id,
              stepNumber: currentStepNumber,
              correlationId,
            });

            if (execResult.status === "RESOLUTION_REQUIRED") {
              await this.scopedClient(principal).agentPlanStep.update({
                where: { id: planStep.id },
                data: { status: StepStatus.SKIPPED,
                  outputResult: (sanitizeAuditJson(execResult.resolution) as Prisma.InputJsonValue) ?? {},
                  executedAt: new Date() },
              });
              cacheItem.status = "SKIPPED";
              finalAssistantText = resolutionQuestion(execResult.resolution);
              eventSink?.sendTextDelta?.(finalAssistantText);
              isLoopTerminated = true;
              break;
            }

            // Subcase B1: T2 / T3 Confirmation Gate (Section 19, 20)
            if (execResult.status === "CONFIRMATION_REQUIRED") {
              await this.scopedClient(principal).agentPlanStep.update({
                where: { id: planStep.id },
                data: {
                  status: StepStatus.AWAITING_CONFIRMATION,
                },
              });

              await this.scopedClient(principal).agentRun.update({
                where: { id: agentRun.id },
                data: {
                  status: AgentRunStatus.AWAITING_CONFIRMATION,
                },
              });

              cacheItem.status = "AWAITING_CONFIRMATION";
              eventSink?.sendPlanUpdate?.({
                planId: plan.id,
                goal: plan.goal,
                steps: [...planStepsCache],
              });

              eventSink?.sendToolCall?.({
                toolName: toolCall.name,
                callId: toolCall.id,
                status: "REQUIRES_CONFIRMATION",
                riskTier: execResult.riskTier,
                confirmationToken: execResult.confirmationToken,
              });

              eventSink?.sendUiCard?.({
                cardType: execResult.card.type,
                cardData: execResult.card.data as unknown as Record<string, unknown>,
                riskTier: execResult.riskTier,
              });

              pausedForConfirmation = true;
              confirmationId = execResult.confirmationId;
              confirmationToken = execResult.confirmationToken;
              finalAssistantText =
                execResult.message ||
                `I have prepared the '${toolCall.name}' action, which requires your confirmation before it can take effect. Please review and confirm above.`;
              finalUiPayload = { cardType: execResult.card.type, ...execResult.card.data };
              isLoopTerminated = true;
              break; // Stop processing further tool calls
            }

            // Subcase B2: Successful Tool Execution
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.COMPLETED,
                outputResult: (sanitizeAuditJson(execResult.data) as Prisma.InputJsonValue) ?? {},
                executedAt: new Date(),
              },
            });

            cacheItem.status = "COMPLETED";
            eventSink?.sendPlanUpdate?.({
              planId: plan.id,
              goal: plan.goal,
              steps: [...planStepsCache],
            });

            eventSink?.sendToolCall?.({
              toolName: toolCall.name,
              callId: toolCall.id,
              status: "EXECUTED",
              riskTier: execResult.riskTier,
              output: execResult.data,
              durationMs: execResult.durationMs,
            });

            await this.handleContextSync(
              principal,
              parsedInput.conversationId,
              toolCall.name,
              toolCall.arguments,
              execResult.data,
              eventSink,
            );

            await this.handleContextSync(
              principal,
              parsedInput.conversationId,
              toolCall.name,
              toolCall.arguments,
              execResult.data,
              eventSink,
            );

            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: typeof execResult.data === "string" ? execResult.data : JSON.stringify(execResult.data),
            });
            if (toolCall.name === "switch_university") {
              finalAssistantText = "Your active university was switched. Start a new conversation to continue in the new university.";
              eventSink?.sendTextDelta?.(finalAssistantText);
              isLoopTerminated = true;
              break;
            }
          } catch (execErr: any) {
            // Tool execution error or policy denial
            logger.warn({ execErr, toolName: toolCall.name }, "Tool execution caught error.");

            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.FAILED,
                outputResult: { error: execErr.message },
                executedAt: new Date(),
              },
            });

            cacheItem.status = "FAILED";
            eventSink?.sendPlanUpdate?.({
              planId: plan.id,
              goal: plan.goal,
              steps: [...planStepsCache],
            });

            eventSink?.sendToolCall?.({
              toolName: toolCall.name,
              callId: toolCall.id,
              status: "FAILED",
              output: { error: execErr.message },
            });

            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({ error: execErr.message }),
            });
          }
        }

        if (pausedForConfirmation || isLoopTerminated) {
          break;
        }

        // If step limit reached during tool batch, formulate final text
        if (stepCount >= maxSteps && !finalAssistantText) {
          assertWithinDeadline("final summary after step limit");
          const summaryRes = await this.gateway.generate({
            slot: "REASONING",
            systemInstruction:
              builtContext.systemInstruction +
              "\n[NOTICE: Maximum 8 tool steps completed. Provide a concise, truthful summary of completed actions without calling more tools.]",
            messages: [...builtContext.messages, ...toolObservations],
            temperature: 0.2,
          });

          finalAssistantText =
            summaryRes.text || "Execution finished up to the maximum 8-step safety limit.";
          eventSink?.sendTextDelta?.(finalAssistantText);
          isLoopTerminated = true;
          break;
        }
      }

      // If loop finished without final text (and not paused)
      if (!finalAssistantText && !pausedForConfirmation) {
        finalAssistantText = "I have completed processing your request.";
        eventSink?.sendTextDelta?.(finalAssistantText);
      }

      // 11. Final Persistence (Section 30, 31)
      const finalMsg = await this.messageService.createAgentMessage(
        parsedInput.conversationId,
        finalAssistantText,
        {
          uiPayload: finalUiPayload,
          messageMetadata: { agentRunId: agentRun.id, phase: pausedForConfirmation ? "awaiting_confirmation" : "final" },
          tokensUsed: totalUsage.totalTokens,
          universityId: principal.universityId,
        },
      );

      const finalStatus = pausedForConfirmation
        ? AgentRunStatus.AWAITING_CONFIRMATION
        : AgentRunStatus.COMPLETED;

      // Update AgentPlan
      if (plan) {
        await this.scopedClient(principal).agentPlan.update({
          where: { id: plan.id },
          data: {
            status: pausedForConfirmation ? PlanStatus.IN_PROGRESS : PlanStatus.COMPLETED,
          },
        });
      }

      // Update AgentRun
      await this.scopedClient(principal).agentRun.update({
        where: { id: agentRun.id },
        data: {
          status: finalStatus,
          promptTokens: totalUsage.promptTokens,
          completionTokens: totalUsage.completionTokens,
          totalTokens: totalUsage.totalTokens,
          executionTimeMs: Date.now() - startTime,
          completedAt: pausedForConfirmation ? null : new Date(),
        },
      });

      if (plan) {
        eventSink?.sendPlanUpdate?.({
          planId: plan.id,
          goal: plan.goal,
          planSummary: plan.planSummary ?? undefined,
          status: pausedForConfirmation ? PlanStatus.IN_PROGRESS : PlanStatus.COMPLETED,
          steps: [...planStepsCache],
        });
      }

      // Emit 'done' SSE event
      eventSink?.sendDone?.({
        agentRunId: agentRun.id,
        messageId: finalMsg.id,
        totalTokens: totalUsage.totalTokens,
        status: pausedForConfirmation ? "WAITING_CONFIRMATION" : "COMPLETED",
        finalContent: finalAssistantText,
        uiPayload: finalUiPayload,
      });

      return {
        agentRunId: agentRun.id,
        status: finalStatus,
        finalMessageId: finalMsg.id,
        confirmationId,
        confirmationToken,
        tokenUsage: totalUsage,
        stepsExecuted: stepCount,
        durationMs: Date.now() - startTime,
        planId: plan?.id,
      };
    } catch (err: any) {
      const isCancelled = signal?.aborted || err instanceof AgentRunCancelledError;
      const isTimeout = err instanceof ExecutionTimeoutError;
      const publicFailure = err instanceof LlmGatewayError ? publicLlmFailure(err) : undefined;
      const errorCode = publicFailure?.code ?? (isCancelled
        ? "CANCELLED"
        : isTimeout
          ? "TIMEOUT"
          : err instanceof TenantQuotaExceededError
            ? "QUOTA_EXCEEDED"
            : "RUNTIME_ERROR");
      const publicErrorMessage = publicFailure?.message ?? (isTimeout
        ? "The request reached the 45-second execution limit. Please try again."
        : isCancelled ? "The request was stopped." : "The assistant could not complete this request.");

      logger.error({ err, agentRunId: agentRun?.id, errorCode }, "AgentRuntime execution failed.");

      // Update AgentRun status
      if (agentRun) {
        try {
          await this.scopedClient(principal).agentRun.update({
            where: { id: agentRun.id },
            data: {
              status: isCancelled ? AgentRunStatus.CANCELLED : AgentRunStatus.FAILED,
              errorMessage: err.message,
              executionTimeMs: Date.now() - startTime,
              completedAt: new Date(),
            },
          });

          if (plan) {
            await this.scopedClient(principal).agentPlan.update({
              where: { id: plan.id },
              data: { status: PlanStatus.FAILED },
            });
          }
        } catch (dbErr) {
          logger.error({ dbErr }, "Failed to update AgentRun to FAILED/CANCELLED status.");
        }
      }

      // Persist the same bounded public provider message sent over SSE so it is
      // available from authorized conversation history after a reload.
      if (agentRun && publicFailure && !isCancelled) {
        try {
          await this.messageService.createAgentMessage(
            parsedInput.conversationId,
            publicErrorMessage,
            {
              messageMetadata: {
                agentRunId: agentRun.id,
                phase: "provider_error",
                errorCode,
              },
              universityId: principal.universityId,
            },
          );
        } catch (messageError) {
          logger.error({ messageError, agentRunId: agentRun.id }, "Failed to persist the public provider failure message.");
        }
      }

      // Emit error & done SSE events
      eventSink?.sendError?.(errorCode, publicErrorMessage);
      if (agentRun) {
        eventSink?.sendDone?.({
          agentRunId: agentRun.id,
          status: isCancelled ? "CANCELLED" : "FAILED",
          finalContent: publicErrorMessage,
        });
      }

      throw err;
    }
  }

  /**
   * Resumes an interrupted or paused AgentRun.
   * Handles:
   * 1. Terminal check (COMPLETED, FAILED, CANCELLED) -> returns 'already_terminal' without replay.
   * 2. Atomic ownership acquisition / fencing -> throws RecoveryOwnershipConflictError if active worker exists.
   * 3. Principal reconstruction and authorization re-validation -> fails closed on revoked membership.
   * 4. Confirmation reconciliation (PENDING, EXPIRED, REJECTED, CONFIRMED):
   *    - Verifies canonical SHA-256 payload hash against tampering.
   *    - Reuses existing ToolExecution if already completed.
   *    - Executes confirmed tool once if not yet executed.
   * 5. Step & ToolExecution reconciliation:
   *    - Completed steps are restored to observation context without re-execution.
   *    - In-flight steps without ToolExecution:
   *      - T0/T1: safe re-execution.
   *      - T2/T3: blocks recovery with 'blocked_uncertain_effect' / UncertainSideEffectError.
   * 6. Deduplication: detects if final AGENT message was already written.
   * 7. Resumes ReAct reasoning loop respecting:
   *    - 8-step safety limit (never resets to 0).
   *    - Active monotonic wall-clock deadline (default 45s).
   *    - Tenant token quota accounting (adds to existing run total).
   *    - Periodic heartbeat updates.
   */
  public async resumeRun(
    agentRunId: string,
    options?: AgentResumeOptions,
  ): Promise<AgentRecoveryResult> {
    const recoveryStartTime = Date.now();
    const correlationId = options?.correlationId ?? crypto.randomUUID();
    const staleThresholdMs = options?.staleThresholdMs ?? STALE_RUN_TIMEOUT_MS;
    const deadlineMs = this.getExecutionDeadlineMs(options?.deadlineMs);
    const deadline = recoveryStartTime + deadlineMs;
    const signal = options?.signal;
    const eventSink = options?.eventSink;
    const maxSteps = Math.min(options?.maxSteps ?? DEFAULT_MAX_STEPS, DEFAULT_MAX_STEPS);

    const assertWithinDeadline = (operationName: string) => {
      if (signal?.aborted) {
        throw new AgentRunCancelledError(`Agent recovery cancelled before ${operationName}.`);
      }
      if (Date.now() > deadline) {
        throw new ExecutionTimeoutError(
          `Agent recovery exceeded active ${deadlineMs}ms wall-clock deadline during ${operationName}.`,
        );
      }
    };

    // 1. Discover only the run identity first. Workers may use the dedicated
    // read-only discovery role; a human/session caller is already tenant-bound.
    const runLocator = options?.callerPrincipal
      ? await this.scopedClient(options.callerPrincipal).agentRun.findUnique({
          where: { id: agentRunId },
          select: { id: true, universityId: true, actorUserId: true },
        })
      : await withWorkerDiscovery((tx) => tx.agentRun.findUnique({
          where: { id: agentRunId },
          select: { id: true, universityId: true, actorUserId: true },
        }));

    if (!runLocator) {
      throw new AgentRunNotFoundError(agentRunId);
    }

    if (!runLocator.actorUserId) {
      throw new AgentRuntimeError(`AgentRun '${agentRunId}' has no associated actorUserId.`);
    }

    // 2. Reconstruct and revalidate the original actor before reading run
    // contents or attempting any tenant-scoped mutation.
    let principal: SessionPrincipal;
    if (options?.callerPrincipal) {
      principal = options.callerPrincipal;
    } else {
      try {
        principal = await IdentityResolver.resolveByUserId(
          runLocator.actorUserId,
          runLocator.universityId,
        );
      } catch (authErr: any) {
        logger.warn({ authErr, runId: agentRunId }, "Actor authorization revoked during recovery.");
        await withTenantContext(
          runLocator.universityId,
          (tx) => tx.agentRun.update({
            where: { id: agentRunId },
            data: {
              status: AgentRunStatus.FAILED,
              errorMessage: `Actor authorization revoked or inactive: ${authErr.message}`,
              completedAt: new Date(),
            },
          }),
          { userId: runLocator.actorUserId },
        );
        return {
          agentRunId,
          status: AgentRunStatus.FAILED,
          recoveryOutcome: "authorization_revoked",
          stepsRecovered: 0,
          stepsExecuted: 0,
          tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
          durationMs: Date.now() - recoveryStartTime,
          errorMessage: `Actor authorization revoked or inactive: ${authErr.message}`,
        };
      }
    }

    if (
      principal.universityId !== runLocator.universityId ||
      principal.userId !== runLocator.actorUserId
    ) {
      throw new ConversationAccessDeniedError(agentRunId, principal.userId);
    }
    if (principal.membershipStatus !== MembershipStatus.ACTIVE) {
      throw new MembershipInactiveError(principal.membershipStatus);
    }

    // 3. Fetch the complete run only through the actor's tenant context.
    const run = await this.scopedClient(principal).agentRun.findUnique({
      where: { id: agentRunId },
      include: {
        plans: {
          include: {
            steps: {
              orderBy: { stepNumber: "asc" },
            },
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        confirmations: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!run) {
      throw new AgentRunNotFoundError(agentRunId);
    }

    if (!run.conversationId) {
      throw new AgentRuntimeError(`AgentRun '${agentRunId}' has no associated conversation.`);
    }
    const conversationId = run.conversationId;

    const actorUserId = run.actorUserId;

    const plan = run.plans[0];

    // 2. Terminal Run Invariant Check: COMPLETED, FAILED, CANCELLED must never be replayed
    if (
      run.status === AgentRunStatus.COMPLETED ||
      run.status === AgentRunStatus.FAILED ||
      run.status === AgentRunStatus.CANCELLED
    ) {
      logger.info({ agentRunId, status: run.status }, "AgentRun is already in a terminal state. Skipping resumption.");
      return {
        agentRunId: run.id,
        status: run.status,
        recoveryOutcome: "already_terminal",
        stepsRecovered: plan?.steps.length ?? 0,
        stepsExecuted: 0,
        tokenUsage: {
          promptTokens: run.promptTokens ?? 0,
          completionTokens: run.completionTokens ?? 0,
          totalTokens: run.totalTokens ?? 0,
        },
        durationMs: run.executionTimeMs ?? 0,
        planId: plan?.id,
        errorMessage: run.errorMessage ?? undefined,
      };
    }

    // 3. Concurrency Control & Exclusive Ownership Fencing
    const now = Date.now();
    if (run.status === AgentRunStatus.RUNNING) {
      const lastHeartbeat = run.heartbeatAt ? run.heartbeatAt.getTime() : run.startedAt?.getTime() ?? run.createdAt.getTime();
      if (now - lastHeartbeat < staleThresholdMs) {
        throw new RecoveryOwnershipConflictError(
          agentRunId,
          `Cannot acquire exclusive recovery ownership for AgentRun '${agentRunId}': active worker has fresh heartbeat (${Math.round((now - lastHeartbeat) / 1000)}s old).`,
        );
      }

      const staleCutoff = new Date(now - staleThresholdMs);
      const claimed = await this.scopedClient(principal).agentRun.updateMany({
        where: {
          id: agentRunId,
          status: AgentRunStatus.RUNNING,
          OR: [
            { heartbeatAt: { lte: staleCutoff } },
            { heartbeatAt: null },
          ],
        },
        data: {
          heartbeatAt: new Date(),
        },
      });

      if (claimed.count === 0) {
        throw new RecoveryOwnershipConflictError(agentRunId);
      }
    } else if (run.status === AgentRunStatus.AWAITING_CONFIRMATION) {
      // Check confirmation state first before claiming
      const latestConf = run.confirmations[0];
      if (latestConf && latestConf.status === ConfirmationStatus.PENDING) {
        if (latestConf.expiresAt.getTime() > now) {
          // Still waiting for human decision!
          logger.info({ agentRunId, confirmationId: latestConf.id }, "Confirmation is still PENDING. Run remains paused.");
          return {
            agentRunId: run.id,
            status: AgentRunStatus.AWAITING_CONFIRMATION,
            recoveryOutcome: "still_awaiting_confirmation",
            confirmationId: latestConf.id,
            confirmationToken: latestConf.confirmationToken,
            stepsRecovered: plan?.steps.length ?? 0,
            stepsExecuted: 0,
            tokenUsage: {
              promptTokens: run.promptTokens ?? 0,
              completionTokens: run.completionTokens ?? 0,
              totalTokens: run.totalTokens ?? 0,
            },
            durationMs: run.executionTimeMs ?? 0,
            planId: plan?.id,
          };
        } else {
          // Pending but expired!
          await this.scopedClient(principal).agentConfirmation.update({
            where: { id: latestConf.id },
            data: { status: ConfirmationStatus.EXPIRED },
          });
          if (latestConf.stepId) {
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: latestConf.stepId },
              data: {
                status: StepStatus.FAILED,
                outputResult: { error: "Confirmation expired after 15 minutes." },
                executedAt: new Date(),
              },
            });
          }
          await this.scopedClient(principal).agentRun.update({
            where: { id: run.id },
            data: {
              status: AgentRunStatus.CANCELLED,
              errorMessage: "Confirmation expired after 15 minutes.",
              completedAt: new Date(),
            },
          });
          return {
            agentRunId: run.id,
            status: AgentRunStatus.CANCELLED,
            recoveryOutcome: "expired_confirmation",
            confirmationId: latestConf.id,
            stepsRecovered: plan?.steps.length ?? 0,
            stepsExecuted: 0,
            tokenUsage: {
              promptTokens: run.promptTokens ?? 0,
              completionTokens: run.completionTokens ?? 0,
              totalTokens: run.totalTokens ?? 0,
            },
            durationMs: run.executionTimeMs ?? 0,
            planId: plan?.id,
            errorMessage: "Confirmation expired after 15 minutes.",
          };
        }
      } else if (latestConf && latestConf.status === ConfirmationStatus.REJECTED) {
        if (latestConf.stepId) {
          await this.scopedClient(principal).agentPlanStep.update({
            where: { id: latestConf.stepId },
            data: {
              status: StepStatus.FAILED,
              outputResult: { error: "Action rejected by human decision-maker." },
              executedAt: new Date(),
            },
          });
        }
        await this.scopedClient(principal).agentRun.update({
          where: { id: run.id },
          data: {
            status: AgentRunStatus.CANCELLED,
            errorMessage: "Confirmation was rejected by human approver.",
            completedAt: new Date(),
          },
        });
        return {
          agentRunId: run.id,
          status: AgentRunStatus.CANCELLED,
          recoveryOutcome: "rejected_confirmation",
          confirmationId: latestConf.id,
          stepsRecovered: plan?.steps.length ?? 0,
          stepsExecuted: 0,
          tokenUsage: {
            promptTokens: run.promptTokens ?? 0,
            completionTokens: run.completionTokens ?? 0,
            totalTokens: run.totalTokens ?? 0,
          },
          durationMs: run.executionTimeMs ?? 0,
          planId: plan?.id,
          errorMessage: "Confirmation was rejected by human approver.",
        };
      } else if (latestConf && latestConf.status === ConfirmationStatus.EXPIRED) {
        await this.scopedClient(principal).agentRun.update({
          where: { id: run.id },
          data: {
            status: AgentRunStatus.CANCELLED,
            errorMessage: "Confirmation expired.",
            completedAt: new Date(),
          },
        });
        return {
          agentRunId: run.id,
          status: AgentRunStatus.CANCELLED,
          recoveryOutcome: "expired_confirmation",
          confirmationId: latestConf.id,
          stepsRecovered: plan?.steps.length ?? 0,
          stepsExecuted: 0,
          tokenUsage: {
            promptTokens: run.promptTokens ?? 0,
            completionTokens: run.completionTokens ?? 0,
            totalTokens: run.totalTokens ?? 0,
          },
          durationMs: run.executionTimeMs ?? 0,
          planId: plan?.id,
          errorMessage: "Confirmation expired.",
        };
      }

      // If status was CONFIRMED (or no confirmation), claim ownership atomically
      const claimed = await this.scopedClient(principal).agentRun.updateMany({
        where: {
          id: agentRunId,
          status: AgentRunStatus.AWAITING_CONFIRMATION,
        },
        data: {
          status: AgentRunStatus.RUNNING,
          heartbeatAt: new Date(),
        },
      });

      if (claimed.count === 0) {
        throw new RecoveryOwnershipConflictError(agentRunId);
      }
    } else {
      throw new RecoveryOwnershipConflictError(
        agentRunId,
        `Cannot resume AgentRun in unexpected status '${run.status}'.`,
      );
    }

    // 4. Deduplication Check: Check if Assistant Message was already persisted before crash
    const confirmedDecision = run.confirmations.find(
      (confirmation) => confirmation.status === ConfirmationStatus.CONFIRMED,
    );
    const existingAgentMsg = confirmedDecision
      ? (await this.scopedClient(principal).message.findMany({
          where: { conversationId, senderType: MessageSenderType.AGENT,
            messageMetadata: { path: ["agentRunId"], equals: run.id } },
          orderBy: { createdAt: "desc" },
          take: 5,
        })).find((message) =>
          (message.messageMetadata as Record<string, unknown> | null)?.phase === "final")
      : await this.scopedClient(principal).message.findFirst({
          where: { conversationId, senderType: MessageSenderType.AGENT,
            createdAt: { gte: run.startedAt ?? run.createdAt } },
          orderBy: { createdAt: "desc" },
        });

    if (existingAgentMsg) {
      logger.info({ agentRunId, messageId: existingAgentMsg.id }, "Assistant message already persisted before crash. Reconciling to COMPLETED.");
      if (plan && plan.status !== PlanStatus.COMPLETED) {
        await this.scopedClient(principal).agentPlan.update({
          where: { id: plan.id },
          data: { status: PlanStatus.COMPLETED },
        });
      }
      await this.scopedClient(principal).agentRun.update({
        where: { id: run.id },
        data: {
          status: AgentRunStatus.COMPLETED,
          completedAt: new Date(),
        },
      });
      eventSink?.sendDone?.({
        agentRunId: run.id,
        messageId: existingAgentMsg.id,
        totalTokens: run.totalTokens ?? 0,
        status: "COMPLETED",
        finalContent: existingAgentMsg.content,
      });
      return {
        agentRunId: run.id,
        status: AgentRunStatus.COMPLETED,
        recoveryOutcome: "resumed_completed",
        finalMessageId: existingAgentMsg.id,
        stepsRecovered: plan?.steps.length ?? 0,
        stepsExecuted: 0,
        tokenUsage: {
          promptTokens: run.promptTokens ?? 0,
          completionTokens: run.completionTokens ?? 0,
          totalTokens: run.totalTokens ?? 0,
        },
        durationMs: run.executionTimeMs ?? 0,
        planId: plan?.id,
      };
    }

    // 6. Step Reconciliation & Prior Observations Reconstruction
    const existingSteps = plan?.steps ?? [];
    const toolObservations: LlmMessage[] = [];
    const planStepsCache: SsePlanStep[] = [];
    let stepsRecovered = 0;
    let newlyExecutedSteps = 0;

    // Load existing tool executions for this run
    const toolExecutions = await this.scopedClient(principal).toolExecution.findMany({
      where: { agentRunId: run.id },
    });
    const toolExecByStepId = new Map<string, ToolExecution>();
    for (const te of toolExecutions) {
      if (te.stepId) {
        toolExecByStepId.set(te.stepId, te);
      }
    }

    // Handle any confirmed confirmation first
    const confirmedConf = run.confirmations.find(
      (c) => c.status === ConfirmationStatus.CONFIRMED,
    );
    if (confirmedConf) {
      // Security Check: Verify SHA-256 payload hash against tampering
      const computedHash = AgentConfirmationService.computePayloadHash(confirmedConf.toolPayload);
      if (computedHash !== confirmedConf.payloadHash) {
        await this.scopedClient(principal).agentRun.update({
          where: { id: run.id },
          data: {
            status: AgentRunStatus.FAILED,
            errorMessage: "Confirmation payload hash mismatch. Security integrity violation.",
            completedAt: new Date(),
          },
        });
        throw new ConfirmationPayloadTamperedError(confirmedConf.id, confirmedConf.payloadHash, computedHash);
      }

      // Check if tool execution already occurred for this confirmation
      const existingConfExec = await this.scopedClient(principal).toolExecution.findFirst({
        where: {
          agentRunId: run.id,
          OR: [
            { stepId: confirmedConf.stepId ?? undefined },
            { idempotencyKey: `tool_exec:${confirmedConf.id}` },
            { idempotencyKey: `confirm:${confirmedConf.id}` },
          ],
        },
      });

      if (existingConfExec) {
        // Reuse existing result without re-executing
        if (confirmedConf.stepId) {
          await this.scopedClient(principal).agentPlanStep.update({
            where: { id: confirmedConf.stepId },
            data: {
              status: existingConfExec.isSuccess ? StepStatus.COMPLETED : StepStatus.FAILED,
              outputResult: (existingConfExec.toolOutput as Prisma.InputJsonValue) ?? {},
              executedAt: existingConfExec.executedAt,
            },
          });
        }
      } else {
        // Execute confirmed tool once
        try {
          const execResult = await this.tools.execute({
            name: confirmedConf.toolName,
            principal,
            input: (confirmedConf.toolPayload as Record<string, unknown>) ?? {},
            agentRunId: run.id,
            conversationId,
            stepId: confirmedConf.stepId ?? undefined,
            stepNumber: existingSteps.length || 1,
            confirmationToken: confirmedConf.confirmationToken,
            idempotencyKey: `tool_exec:${confirmedConf.id}`,
            correlationId,
          });

          if (execResult.status === "RESOLUTION_REQUIRED") {
            throw new Error("The confirmed entity is no longer available in the authorized scope.");
          }

          if (execResult.status === "SUCCESS") {
            if (confirmedConf.stepId) {
              await this.scopedClient(principal).agentPlanStep.update({
                where: { id: confirmedConf.stepId },
                data: {
                  status: StepStatus.COMPLETED,
                  outputResult: (sanitizeAuditJson(execResult.data) as Prisma.InputJsonValue) ?? {},
                  executedAt: new Date(),
                },
              });
            }
            newlyExecutedSteps++;
            await this.handleContextSync(
              principal,
              conversationId,
              confirmedConf.toolName,
              confirmedConf.toolPayload,
              execResult.data,
              eventSink,
            );
            toolObservations.push({
              role: "tool",
              name: confirmedConf.toolName,
              content: typeof execResult.data === "string" ? execResult.data : JSON.stringify(execResult.data),
            });
          }
        } catch (execErr: any) {
          if (confirmedConf.stepId) {
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: confirmedConf.stepId },
              data: {
                status: StepStatus.FAILED,
                outputResult: { error: execErr.message },
                executedAt: new Date(),
              },
            });
          }
        }
      }
    }

    // Refresh steps after confirmation reconciliation
    const refreshedSteps = await this.scopedClient(principal).agentPlanStep.findMany({
      where: { agentPlanId: plan?.id },
      orderBy: { stepNumber: "asc" },
    });

    for (const step of refreshedSteps) {
      if (step.status === StepStatus.COMPLETED) {
        stepsRecovered++;
        const contentStr = typeof step.outputResult === "string"
          ? step.outputResult
          : JSON.stringify(step.outputResult ?? {});
        const recoveredCallId = appendRecoveredToolCall(toolObservations, step.id, step.actionType, step.inputParams);
        toolObservations.push({
          role: "tool",
          name: step.actionType,
          toolCallId: recoveredCallId,
          content: contentStr,
        });
        planStepsCache.push({
          stepNumber: step.stepNumber,
          actionType: step.actionType,
          description: step.description,
          status: "COMPLETED",
          toolName: step.actionType,
        });
      } else if (step.status === StepStatus.FAILED) {
        stepsRecovered++;
        const contentStr = typeof step.outputResult === "string"
          ? step.outputResult
          : JSON.stringify(step.outputResult ?? { error: "Step failed." });
        const recoveredCallId = appendRecoveredToolCall(toolObservations, step.id, step.actionType, step.inputParams);
        toolObservations.push({
          role: "tool",
          name: step.actionType,
          toolCallId: recoveredCallId,
          content: contentStr,
        });
        planStepsCache.push({
          stepNumber: step.stepNumber,
          actionType: step.actionType,
          description: step.description,
          status: "FAILED",
          toolName: step.actionType,
        });
      } else if (step.status === StepStatus.RUNNING) {
        // Step in-flight when crash occurred
        const toolExec = toolExecByStepId.get(step.id);
        if (toolExec) {
          // Tool executed before crash!
          const isSuccess = toolExec.isSuccess;
          await this.scopedClient(principal).agentPlanStep.update({
            where: { id: step.id },
            data: {
              status: isSuccess ? StepStatus.COMPLETED : StepStatus.FAILED,
              outputResult: (toolExec.toolOutput as Prisma.InputJsonValue) ?? {},
              executedAt: toolExec.executedAt,
            },
          });
          stepsRecovered++;
          const contentStr = typeof toolExec.toolOutput === "string"
            ? toolExec.toolOutput
            : JSON.stringify(toolExec.toolOutput ?? {});
          const recoveredCallId = appendRecoveredToolCall(toolObservations, step.id, step.actionType, step.inputParams);
          toolObservations.push({
            role: "tool",
            name: step.actionType,
            toolCallId: recoveredCallId,
            content: contentStr,
          });
          planStepsCache.push({
            stepNumber: step.stepNumber,
            actionType: step.actionType,
            description: step.description,
            status: isSuccess ? "COMPLETED" : "FAILED",
            toolName: step.actionType,
          });
        } else {
          // No ToolExecution record exists
          const toolDef = this.tools.get(step.actionType);
          const isNonIdempotentT2T3 =
            toolDef &&
            (toolDef.riskTier === RiskTier.T2 || toolDef.riskTier === RiskTier.T3);

          if (isNonIdempotentT2T3) {
            // Block recovery: uncertain side effect cannot be blindly retried
            logger.error(
              { agentRunId: run.id, stepNumber: step.stepNumber, toolName: step.actionType },
              "Recovery blocked: uncertain non-idempotent T2/T3 side effect without ToolExecution record.",
            );
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: step.id },
              data: {
                status: StepStatus.FAILED,
                outputResult: { error: "Execution interrupted during non-idempotent operation; cannot safely retry." },
                executedAt: new Date(),
              },
            });
                await this.scopedClient(principal).agentRun.update({
              where: { id: run.id },
              data: {
                status: AgentRunStatus.FAILED,
                errorMessage: `Recovery blocked: uncertain side effect at step ${step.stepNumber} (${step.actionType}).`,
                completedAt: new Date(),
              },
            });
            if (options?.throwOnBlockedSideEffect) {
              throw new UncertainSideEffectError(run.id, step.stepNumber, step.actionType);
            }
            return {
              agentRunId: run.id,
              status: AgentRunStatus.FAILED,
              recoveryOutcome: "blocked_uncertain_effect",
              stepsRecovered,
              stepsExecuted: newlyExecutedSteps,
              tokenUsage: {
                promptTokens: run.promptTokens ?? 0,
                completionTokens: run.completionTokens ?? 0,
                totalTokens: run.totalTokens ?? 0,
              },
              durationMs: (run.executionTimeMs ?? 0) + (Date.now() - recoveryStartTime),
              planId: plan?.id,
              errorMessage: `Recovery blocked: uncertain non-idempotent side effect at step ${step.stepNumber} (${step.actionType}).`,
            };
          } else {
            // Safe T0/T1: re-execute step
            try {
              const execResult = await this.tools.execute({
                name: step.actionType,
                principal,
                input: (step.inputParams as Record<string, unknown>) ?? {},
                agentRunId: run.id,
                conversationId,
                stepId: step.id,
                stepNumber: step.stepNumber,
                correlationId,
              });
              if (execResult.status === "RESOLUTION_REQUIRED") {
                await this.scopedClient(principal).agentPlanStep.update({ where: { id: step.id },
                  data: { status: StepStatus.SKIPPED,
                    outputResult: (sanitizeAuditJson(execResult.resolution) as Prisma.InputJsonValue) ?? {},
                    executedAt: new Date() } });
                toolObservations.push({ role: "tool", name: step.actionType,
                  content: wrapUntrustedData(JSON.stringify({ status: "RESOLUTION_REQUIRED", resolution: execResult.resolution }), "entity_resolution") });
                continue;
              }
              if (execResult.status === "SUCCESS") {
                await this.scopedClient(principal).agentPlanStep.update({
                  where: { id: step.id },
                  data: {
                    status: StepStatus.COMPLETED,
                    outputResult: (sanitizeAuditJson(execResult.data) as Prisma.InputJsonValue) ?? {},
                    executedAt: new Date(),
                  },
                });
                newlyExecutedSteps++;
                const contentStr = typeof execResult.data === "string"
                  ? execResult.data
                  : JSON.stringify(execResult.data);
                toolObservations.push({
                  role: "tool",
                  name: step.actionType,
                  content: contentStr,
                });
                planStepsCache.push({
                  stepNumber: step.stepNumber,
                  actionType: step.actionType,
                  description: step.description,
                  status: "COMPLETED",
                  toolName: step.actionType,
                });
              }
            } catch (retryErr: any) {
              await this.scopedClient(principal).agentPlanStep.update({
                where: { id: step.id },
                data: {
                  status: StepStatus.FAILED,
                  outputResult: { error: retryErr.message },
                  executedAt: new Date(),
                },
              });
              toolObservations.push({
                role: "tool",
                name: step.actionType,
                content: JSON.stringify({ error: retryErr.message }),
              });
              planStepsCache.push({
                stepNumber: step.stepNumber,
                actionType: step.actionType,
                description: step.description,
                status: "FAILED",
                toolName: step.actionType,
              });
            }
          }
        }
      }
    }

    // 7. Context Reconstruction for Resumed ReAct Loop
    const lastUserMessage = await this.scopedClient(principal).message.findFirst({
      where: {
        conversationId,
        senderType: MessageSenderType.USER,
        createdAt: { lte: run.startedAt ?? run.createdAt },
      },
      orderBy: { createdAt: "desc" },
    });
    const userMessageContent = plan?.goal || lastUserMessage?.content || "Resume processing";

    const builtContext = await this.contextBuilder.buildContext({
      conversationId,
      currentUserMessage: userMessageContent,
      principal,
      specialistIds: [run.agentType as SpecialistId],
      modelSlot: "REASONING",
      correlationId,
    });

    // 8. Resumed ReAct Reasoning Loop
    // Step count starts at the count of steps already attempted. Cap is preserved!
    let stepCount = refreshedSteps.length;
    let finalAssistantText = "";
    let finalUiPayload: any = null;
    let pausedForConfirmation = false;
    let confirmationId: string | undefined = undefined;
    let confirmationToken: string | undefined = undefined;
    let isLoopTerminated = false;
    let loopIteration = 0;
    const MAX_REACT_LOOPS = 10;

    const accumulatedUsage: AgentTurnTokenUsage = {
      promptTokens: run.promptTokens ?? 0,
      completionTokens: run.completionTokens ?? 0,
      totalTokens: run.totalTokens ?? 0,
    };

    try {
      while (!isLoopTerminated && loopIteration < MAX_REACT_LOOPS) {
        loopIteration++;
        assertWithinDeadline(`recovery reasoning iteration ${loopIteration}`);

        // Update heartbeat
                await this.scopedClient(principal).agentRun.update({
          where: { id: run.id },
          data: { heartbeatAt: new Date() },
        });

        // Quota check
        await this.quotaService.checkQuota({ universityId: principal.universityId });

        // If step count already reached maxSteps, do not propose more tools; synthesize final answer
        if (stepCount >= maxSteps) {
          logger.warn(
            { agentRunId: run.id, stepCount, maxSteps },
            "Resumed run reached maxSteps limit. Generating final summary.",
          );
          const summaryRes = await this.gateway.generate({
            slot: "REASONING",
            systemInstruction:
              builtContext.systemInstruction +
              "\n[NOTICE: Maximum 8 tool steps completed across runs. Provide a concise, truthful summary of completed actions without calling more tools.]",
            messages: [...builtContext.messages, ...toolObservations],
            temperature: 0.2,
          });
          finalAssistantText =
            summaryRes.text || "Execution finished up to the maximum 8-step safety limit.";
          eventSink?.sendTextDelta?.(finalAssistantText);
          isLoopTerminated = true;
          break;
        }

        const currentMessages: LlmMessage[] = [
          ...builtContext.messages,
          ...toolObservations,
        ];

        const remainingTimeMs = Math.max(1000, deadline - Date.now());
        const llmResponse = await this.gateway.generate(
          {
            slot: "REASONING",
            systemInstruction: builtContext.systemInstruction,
            messages: currentMessages,
            tools: builtContext.toolDeclarations,
            temperature: 0.2,
            tenantContext: {
              universityId: principal.universityId,
              agentRunId: run.id,
              actorUserId: principal.userId,
              actorMembershipId: principal.membershipId,
            },
            correlationId,
          },
          {
            signal,
            timeoutMs: remainingTimeMs,
          },
        );

        // Accumulate token usage
        const pTokens = llmResponse.usage.promptTokens ?? 0;
        const cTokens = llmResponse.usage.completionTokens ?? 0;
        const tTokens = llmResponse.usage.totalTokens ?? pTokens + cTokens;
        accumulatedUsage.promptTokens += pTokens;
        accumulatedUsage.completionTokens += cTokens;
        accumulatedUsage.totalTokens += tTokens;

        if (llmResponse.publicSummary) {
          eventSink?.sendThought?.(llmResponse.publicSummary, {
            stepNumber: stepCount + 1,
            agentType: run.agentType,
          });
        }

        // Direct Answer
        if (!llmResponse.toolCalls || llmResponse.toolCalls.length === 0) {
          finalAssistantText = llmResponse.text || "I have completed your request.";
          eventSink?.sendTextDelta?.(finalAssistantText);
          isLoopTerminated = true;
          break;
        }

        // Process proposed tools
        toolObservations.push({
          role: "assistant",
          content: llmResponse.text,
          toolCalls: llmResponse.toolCalls,
        });
        for (const toolCall of llmResponse.toolCalls) {
          if (stepCount >= maxSteps) {
            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({
                error: "Execution limit reached: maximum 8 tool steps allowed per run.",
              }),
            });
            isLoopTerminated = true;
            break;
          }

          stepCount++;
          const currentStepNumber = stepCount;

          const planStep = await this.scopedClient(principal).agentPlanStep.create({
            data: {
              agentPlanId: plan?.id ?? "",
              stepNumber: currentStepNumber,
              actionType: toolCall.name.slice(0, 100),
              description: `Execute ${toolCall.name}`,
              inputParams: (sanitizeAuditJson(toolCall.arguments) as Prisma.InputJsonValue) ?? {},
              status: StepStatus.RUNNING,
            },
          });

          const cacheItem: SsePlanStep = {
            stepNumber: currentStepNumber,
            actionType: toolCall.name,
            description: `Execute ${toolCall.name}`,
            status: "RUNNING",
            toolName: toolCall.name,
          };
          planStepsCache.push(cacheItem);

          eventSink?.sendPlanUpdate?.({
            planId: plan?.id ?? "",
            goal: plan?.goal ?? "",
            steps: [...planStepsCache],
          });

          eventSink?.sendToolCall?.({
            toolName: toolCall.name,
            callId: toolCall.id,
            status: "CALLING",
            input: toolCall.arguments,
          });

          assertWithinDeadline(`resumed tool execution ${toolCall.name}`);

          const toolDef = this.tools.get(toolCall.name);
          if (!toolDef) {
                  await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.FAILED,
                executedAt: new Date(),
                outputResult: { error: `Tool '${toolCall.name}' is not recognized or registered.` },
              },
            });
            cacheItem.status = "FAILED";
            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({ error: `Tool '${toolCall.name}' not found.` }),
            });
            continue;
          }

          if (toolDef.isHumanOnly) {
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.FAILED,
                executedAt: new Date(),
                outputResult: { error: `Policy Denial: Action '${toolCall.name}' is reserved exclusively for human decision-makers.` },
              },
            });
            cacheItem.status = "FAILED";
            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({
                error: `Policy Denial: Action '${toolCall.name}' is reserved exclusively for human decision-makers.`,
              }),
            });
            continue;
          }

          try {
            const execResult = await this.tools.execute({
              name: toolCall.name,
              principal,
              input: toolCall.arguments,
              agentRunId: run.id,
              conversationId,
              stepId: planStep.id,
              stepNumber: currentStepNumber,
              correlationId,
            });

            if (execResult.status === "RESOLUTION_REQUIRED") {
              await this.scopedClient(principal).agentPlanStep.update({
                where: { id: planStep.id },
                data: { status: StepStatus.SKIPPED,
                  outputResult: (sanitizeAuditJson(execResult.resolution) as Prisma.InputJsonValue) ?? {},
                  executedAt: new Date() },
              });
              cacheItem.status = "SKIPPED";
              finalAssistantText = resolutionQuestion(execResult.resolution);
              eventSink?.sendTextDelta?.(finalAssistantText);
              isLoopTerminated = true;
              break;
            }

            if (execResult.status === "CONFIRMATION_REQUIRED") {
              await this.scopedClient(principal).agentPlanStep.update({
                where: { id: planStep.id },
                data: { status: StepStatus.AWAITING_CONFIRMATION },
              });
              await this.scopedClient(principal).agentRun.update({
                where: { id: run.id },
                data: { status: AgentRunStatus.AWAITING_CONFIRMATION },
              });
              cacheItem.status = "AWAITING_CONFIRMATION";
              eventSink?.sendPlanUpdate?.({
                planId: plan?.id ?? "",
                goal: plan?.goal ?? "",
                steps: [...planStepsCache],
              });
              eventSink?.sendToolCall?.({
                toolName: toolCall.name,
                callId: toolCall.id,
                status: "REQUIRES_CONFIRMATION",
                riskTier: execResult.riskTier,
                confirmationToken: execResult.confirmationToken,
              });
              eventSink?.sendUiCard?.({
                cardType: execResult.card.type,
                cardData: execResult.card.data as unknown as Record<string, unknown>,
                riskTier: execResult.riskTier,
              });
              pausedForConfirmation = true;
              confirmationId = execResult.confirmationId;
              confirmationToken = execResult.confirmationToken;
              finalAssistantText =
                execResult.message ||
                `I have prepared the '${toolCall.name}' action, which requires your confirmation before it can take effect. Please review and confirm above.`;
              finalUiPayload = { cardType: execResult.card.type, ...execResult.card.data };
              isLoopTerminated = true;
              break;
            }

            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.COMPLETED,
                outputResult: (sanitizeAuditJson(execResult.data) as Prisma.InputJsonValue) ?? {},
                executedAt: new Date(),
              },
            });
            newlyExecutedSteps++;
            cacheItem.status = "COMPLETED";
            eventSink?.sendToolCall?.({
              toolName: toolCall.name,
              callId: toolCall.id,
              status: "EXECUTED",
              riskTier: execResult.riskTier,
              output: execResult.data,
              durationMs: execResult.durationMs,
            });

            await this.handleContextSync(
              principal,
              conversationId,
              toolCall.name,
              toolCall.arguments,
              execResult.data,
              eventSink,
            );
            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: typeof execResult.data === "string" ? execResult.data : JSON.stringify(execResult.data),
            });
            if (toolCall.name === "switch_university") {
              finalAssistantText = "Your active university was switched. Start a new conversation to continue in the new university.";
              eventSink?.sendTextDelta?.(finalAssistantText);
              isLoopTerminated = true;
              break;
            }
          } catch (toolExecErr: any) {
            await this.scopedClient(principal).agentPlanStep.update({
              where: { id: planStep.id },
              data: {
                status: StepStatus.FAILED,
                outputResult: { error: toolExecErr.message },
                executedAt: new Date(),
              },
            });
            cacheItem.status = "FAILED";
            toolObservations.push({
              role: "tool",
              name: toolCall.name,
              toolCallId: toolCall.id,
              content: JSON.stringify({ error: toolExecErr.message }),
            });
          }
        }

        if (pausedForConfirmation || isLoopTerminated) {
          break;
        }

        if (stepCount >= maxSteps && !finalAssistantText) {
          assertWithinDeadline("resumed final summary after step limit");
          const summaryRes = await this.gateway.generate({
            slot: "REASONING",
            systemInstruction:
              builtContext.systemInstruction +
              "\n[NOTICE: Maximum 8 tool steps completed across runs. Provide a concise, truthful summary of completed actions without calling more tools.]",
            messages: [...builtContext.messages, ...toolObservations],
            temperature: 0.2,
          });
          finalAssistantText =
            summaryRes.text || "Execution finished up to the maximum 8-step safety limit.";
          eventSink?.sendTextDelta?.(finalAssistantText);
          isLoopTerminated = true;
          break;
        }
      }

      if (!finalAssistantText && !pausedForConfirmation) {
        finalAssistantText = "I have resumed and completed processing your request.";
        eventSink?.sendTextDelta?.(finalAssistantText);
      }

      // 9. Final Persistence
      const finalMsg = await this.messageService.createAgentMessage(
        conversationId,
        finalAssistantText,
        {
          uiPayload: finalUiPayload,
          messageMetadata: { agentRunId: run.id, phase: pausedForConfirmation ? "awaiting_confirmation" : "final" },
          tokensUsed: accumulatedUsage.totalTokens,
          universityId: principal.universityId,
        },
      );

      const finalStatus = pausedForConfirmation
        ? AgentRunStatus.AWAITING_CONFIRMATION
        : AgentRunStatus.COMPLETED;

      if (plan) {
        await this.scopedClient(principal).agentPlan.update({
          where: { id: plan.id },
          data: {
            status: pausedForConfirmation ? PlanStatus.IN_PROGRESS : PlanStatus.COMPLETED,
          },
        });
      }

      const totalDurationMs = (run.executionTimeMs ?? 0) + (Date.now() - recoveryStartTime);
      await this.scopedClient(principal).agentRun.update({
        where: { id: run.id },
        data: {
          status: finalStatus,
          promptTokens: accumulatedUsage.promptTokens,
          completionTokens: accumulatedUsage.completionTokens,
          totalTokens: accumulatedUsage.totalTokens,
          executionTimeMs: totalDurationMs,
          completedAt: pausedForConfirmation ? null : new Date(),
        },
      });

      if (plan) {
        eventSink?.sendPlanUpdate?.({
          planId: plan.id,
          goal: plan.goal,
          planSummary: plan.planSummary ?? undefined,
          status: pausedForConfirmation ? PlanStatus.IN_PROGRESS : PlanStatus.COMPLETED,
          steps: [...planStepsCache],
        });
      }

      eventSink?.sendDone?.({
        agentRunId: run.id,
        messageId: finalMsg.id,
        totalTokens: accumulatedUsage.totalTokens,
        status: pausedForConfirmation ? "WAITING_CONFIRMATION" : "COMPLETED",
        finalContent: finalAssistantText,
        uiPayload: finalUiPayload,
      });

      return {
        agentRunId: run.id,
        status: finalStatus,
        recoveryOutcome: pausedForConfirmation
          ? "resumed_awaiting_confirmation"
          : "resumed_completed",
        finalMessageId: finalMsg.id,
        confirmationId,
        confirmationToken,
        stepsRecovered,
        stepsExecuted: newlyExecutedSteps,
        tokenUsage: accumulatedUsage,
        durationMs: totalDurationMs,
        planId: plan?.id,
      };
    } catch (err: any) {
      const isCancelled = signal?.aborted || err instanceof AgentRunCancelledError;
      const isTimeout = err instanceof ExecutionTimeoutError;
      const errorCode = isCancelled
        ? "CANCELLED"
        : isTimeout
          ? "TIMEOUT"
          : err instanceof TenantQuotaExceededError
            ? "QUOTA_EXCEEDED"
            : "RUNTIME_ERROR";

      logger.error({ err, agentRunId: run.id, errorCode }, "AgentRuntime recovery execution failed.");

      try {
        await this.scopedClient(principal).agentRun.update({
          where: { id: run.id },
          data: {
            status: isCancelled ? AgentRunStatus.CANCELLED : AgentRunStatus.FAILED,
            errorMessage: err.message,
            executionTimeMs: (run.executionTimeMs ?? 0) + (Date.now() - recoveryStartTime),
            completedAt: new Date(),
          },
        });
        if (plan) {
          await this.scopedClient(principal).agentPlan.update({
            where: { id: plan.id },
            data: { status: PlanStatus.FAILED },
          });
        }
      } catch (dbErr) {
        logger.error({ dbErr }, "Failed to update AgentRun to FAILED/CANCELLED during recovery.");
      }

      eventSink?.sendError?.(errorCode, err.message);
      eventSink?.sendDone?.({
        agentRunId: run.id,
        status: isCancelled ? "CANCELLED" : "FAILED",
        finalContent: `Error: ${err.message}`,
      });

      throw err;
    }
  }

  /**
   * Synchronizes conversation active event context upon successful execution of
   * event-management tools (Prompt 65).
   */
  private async handleContextSync(
    principal: SessionPrincipal,
    conversationId: string,
    toolName: string,
    toolInput: any,
    toolOutput: any,
    eventSink?: AgentEventSink,
  ): Promise<void> {
    try {
      if (
        toolName === "create_event" ||
        toolName === "focus_event" ||
        (toolName === "get_event" && Boolean(toolInput?.focus))
      ) {
        if (toolOutput && typeof toolOutput === "object" && toolOutput.id) {
          const eventId = toolOutput.id as string;
          const eventTitle = (toolOutput.title as string) || "Active Event";
          const eventSlug = (toolOutput.slug as string) || "";
          const status = (toolOutput.status as string) || "DRAFT";

          await this.scopedClient(principal).conversation.update({
            where: { id: conversationId },
            data: { eventId },
          });

          eventSink?.sendContextUpdate?.({
            type: "context_update",
            conversationId,
            activeEvent: {
              id: eventId,
              title: eventTitle,
              slug: eventSlug,
              status,
            },
          });
        }
      } else if (toolName === "clear_active_event") {
        await this.scopedClient(principal).conversation.update({
          where: { id: conversationId },
          data: { eventId: null },
        });

        eventSink?.sendContextUpdate?.({
          type: "context_update",
          conversationId,
          activeEvent: null,
        });
      } else if (
        toolName === "update_event" ||
        toolName === "publish_event" ||
        toolName === "cancel_or_postpone_event"
      ) {
        if (toolOutput && typeof toolOutput === "object" && toolOutput.id) {
          const conv = await this.scopedClient(principal).conversation.findUnique({
            where: { id: conversationId },
            select: { eventId: true },
          });
          if (conv?.eventId === toolOutput.id) {
            eventSink?.sendContextUpdate?.({
              type: "context_update",
              conversationId,
              activeEvent: {
                id: toolOutput.id,
                title: (toolOutput.title as string) || "Active Event",
                slug: (toolOutput.slug as string) || "",
                status: (toolOutput.status as string) || "PUBLISHED",
              },
            });
          }
        }
      }
    } catch (err: any) {
      logger.warn(
        { err, conversationId, toolName },
        "Context synchronization encountered non-fatal error.",
      );
    }
  }

  /**
   * Scans the database for runs eligible for crash recovery:
   * 1. RUNNING runs with stale heartbeats (> staleThresholdMs ago, default 45s).
   * 2. AWAITING_CONFIRMATION runs whose associated confirmation has been decided (CONFIRMED, REJECTED)
   *    or expired (expiresAt <= now).
   */
  public async findRecoverableRuns(options?: {
    universityId?: string;
    staleThresholdMs?: number;
    limit?: number;
  }): Promise<string[]> {
    const staleThresholdMs = options?.staleThresholdMs ?? STALE_RUN_TIMEOUT_MS;
    const staleCutoff = new Date(Date.now() - staleThresholdMs);
    const limit = options?.limit ?? 50;

    // 1. Stale RUNNING runs
    const staleRunningRuns = await withWorkerDiscovery((tx) => tx.agentRun.findMany({
      where: {
        ...(options?.universityId ? { universityId: options.universityId } : {}),
        status: AgentRunStatus.RUNNING,
        OR: [
          { heartbeatAt: { lte: staleCutoff } },
          { AND: [{ heartbeatAt: null }, { startedAt: { lte: staleCutoff } }] },
        ],
      },
      select: { id: true },
      orderBy: { createdAt: "asc" },
      take: limit,
    }));

    // 2. AWAITING_CONFIRMATION runs with decided or expired confirmations
    const decidedConfirmations = await withWorkerDiscovery((tx) => tx.agentConfirmation.findMany({
      where: {
        ...(options?.universityId ? { universityId: options.universityId } : {}),
        agentRun: {
          status: AgentRunStatus.AWAITING_CONFIRMATION,
        },
        OR: [
          { status: { in: [ConfirmationStatus.CONFIRMED, ConfirmationStatus.REJECTED, ConfirmationStatus.EXPIRED] } },
          { AND: [{ status: ConfirmationStatus.PENDING }, { expiresAt: { lte: new Date() } }] },
        ],
      },
      select: { agentRunId: true },
      distinct: ["agentRunId"],
      take: limit,
    }));

    const ids = new Set<string>();
    for (const r of staleRunningRuns) {
      ids.add(r.id);
    }
    for (const c of decidedConfirmations) {
      ids.add(c.agentRunId);
    }

    return Array.from(ids).slice(0, limit);
  }
}

// Default singleton export
export const agentRuntime = new AgentRuntime();
