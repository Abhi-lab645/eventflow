import { z } from "zod";
import {
  AgentRunStatus,
  PlanStatus,
  StepStatus,
  RiskTier,
  type AgentRun,
  type AgentPlan,
  type AgentPlanStep,
  type ToolExecution,
  type AgentConfirmation,
} from "@eventflow/db";
import type { UiPayloadCard, ConfirmationCardData } from "@eventflow/shared";
import type { SessionPrincipal } from "./identity.resolver";
import type { LlmToolDeclaration, LlmUsage, ModelSlot } from "./llm/types";
import type { SpecialistId } from "../specialists/specialist.types";

// =============================================================
// RUNTIME ERROR CLASSES
// =============================================================

export class AgentRuntimeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgentRuntimeError";
  }
}

export class ExecutionTimeoutError extends AgentRuntimeError {
  constructor(message = "Agent execution exceeded 45-second active wall-clock deadline.") {
    super(message);
    this.name = "ExecutionTimeoutError";
  }
}

export class StepLimitExceededError extends AgentRuntimeError {
  constructor(message = "Agent execution exceeded maximum allowed 8 tool steps.") {
    super(message);
    this.name = "StepLimitExceededError";
  }
}

export class AgentRunCancelledError extends AgentRuntimeError {
  constructor(message = "Agent run was cancelled.") {
    super(message);
    this.name = "AgentRunCancelledError";
  }
}

export class AgentRunAlreadyActiveError extends AgentRuntimeError {
  public readonly conversationId: string;
  constructor(conversationId: string) {
    super(`Conversation '${conversationId}' is currently busy with an in-flight agent run. Please wait.`);
    this.name = "AgentRunAlreadyActiveError";
    this.conversationId = conversationId;
  }
}

export class AgentRunNotFoundError extends AgentRuntimeError {
  public readonly agentRunId: string;
  constructor(agentRunId: string) {
    super(`AgentRun '${agentRunId}' not found.`);
    this.name = "AgentRunNotFoundError";
    this.agentRunId = agentRunId;
  }
}

export class RecoveryOwnershipConflictError extends AgentRuntimeError {
  public readonly agentRunId: string;
  constructor(agentRunId: string, message?: string) {
    super(
      message ??
        `Could not acquire exclusive recovery ownership for AgentRun '${agentRunId}'. Another worker is actively executing.`,
    );
    this.name = "RecoveryOwnershipConflictError";
    this.agentRunId = agentRunId;
  }
}

export class UncertainSideEffectError extends AgentRuntimeError {
  public readonly agentRunId: string;
  public readonly stepNumber: number;
  public readonly toolName: string;
  constructor(agentRunId: string, stepNumber: number, toolName: string) {
    super(
      `Recovery blocked for AgentRun '${agentRunId}' at step ${stepNumber} (${toolName}): uncertain external side effect cannot be safely reconciled without risk of duplicate execution.`,
    );
    this.name = "UncertainSideEffectError";
    this.agentRunId = agentRunId;
    this.stepNumber = stepNumber;
    this.toolName = toolName;
  }
}

// =============================================================
// SSE TYPED EVENT CONTRACTS (Compatible with stream.routes.ts)
// =============================================================

export type AgentSseEventType =
  | "thought"
  | "plan_update"
  | "tool_call"
  | "ui_card"
  | "text_delta"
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
  status: "PENDING" | "RUNNING" | "AWAITING_CONFIRMATION" | "COMPLETED" | "FAILED" | "CANCELLED" | "SKIPPED";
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

export interface SseDonePayload {
  agentRunId?: string;
  messageId?: string;
  totalTokens?: number;
  status: "COMPLETED" | "WAITING_CONFIRMATION" | "FAILED" | "CANCELLED";
  finalContent?: string;
  uiPayload?: unknown;
}

export interface SseErrorPayload {
  code: string;
  message: string;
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

/**
 * Event sink interface allowing AgentRuntime to emit SSE events
 * to an HTTP response, in-memory test collector, or message queue.
 */
export interface AgentEventSink {
  sendThought?: (thought: string, options?: { stepNumber?: number; agentType?: string }) => void;
  sendPlanUpdate?: (plan: SsePlanUpdatePayload) => void;
  sendToolCall?: (toolCall: SseToolCallPayload) => void;
  sendUiCard?: (card: SseUiCardPayload) => void;
  sendTextDelta?: (delta: string, accumulated?: string) => void;
  sendContextUpdate?: (context: SseContextUpdatePayload) => void;
  sendDone?: (done: SseDonePayload) => void;
  sendError?: (code: string, message: string) => void;
}

// =============================================================
// RUNTIME INPUT & EXECUTION OPTIONS
// =============================================================

export interface AgentAttachmentInput {
  fileId: string;
}

export interface AgentTurnInput {
  principal: SessionPrincipal;
  conversationId: string;
  userMessage: string;
  userMessageId?: string;
  externalMessageId?: string;
  attachments?: (string | AgentAttachmentInput)[];
}

export const AgentTurnInputSchema = z.object({
  conversationId: z.string().uuid("Invalid conversationId UUID"),
  userMessage: z.string().trim().min(1, "userMessage cannot be empty"),
  userMessageId: z.string().uuid("Invalid userMessageId UUID").optional(),
  externalMessageId: z.string().max(255).optional(),
  attachments: z
    .array(
      z.union([
        z.string().uuid(),
        z.object({
          fileId: z.string().uuid(),
        }),
      ]),
    )
    .optional(),
});

export interface AgentExecutionOptions {
  signal?: AbortSignal;
  eventSink?: AgentEventSink;
  maxSteps?: number; // Capped at 8
  deadlineMs?: number; // Capped at 45,000ms (45 seconds)
  correlationId?: string;
  forceSpecialistId?: SpecialistId;
}

// =============================================================
// RUNTIME RESULT CONTRACTS
// =============================================================

export interface AgentTurnTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AgentTurnResult {
  agentRunId: string;
  status: AgentRunStatus;
  finalMessageId?: string;
  confirmationId?: string;
  confirmationToken?: string;
  tokenUsage: AgentTurnTokenUsage;
  stepsExecuted: number;
  durationMs: number;
  planId?: string;
  errorMessage?: string;
}

// =============================================================
// RECOVERY CONTRACTS (Prompt 49)
// =============================================================

export type RecoveryOutcome =
  | "already_terminal"
  | "still_awaiting_confirmation"
  | "resumed_completed"
  | "resumed_awaiting_confirmation"
  | "rejected_confirmation"
  | "expired_confirmation"
  | "blocked_uncertain_effect"
  | "ownership_conflict"
  | "authorization_revoked";

export interface AgentResumeOptions {
  callerPrincipal?: SessionPrincipal;
  signal?: AbortSignal;
  eventSink?: AgentEventSink;
  deadlineMs?: number; // Bounded active execution deadline for resumed portion (default 45_000ms)
  maxSteps?: number; // Overall run limit (default 8)
  correlationId?: string;
  staleThresholdMs?: number; // Stale heartbeat threshold (default 45_000ms)
  throwOnBlockedSideEffect?: boolean;
}

export interface AgentRecoveryResult {
  agentRunId: string;
  status: AgentRunStatus;
  recoveryOutcome: RecoveryOutcome;
  finalMessageId?: string;
  confirmationId?: string;
  confirmationToken?: string;
  stepsRecovered: number;
  stepsExecuted: number;
  tokenUsage: AgentTurnTokenUsage;
  durationMs: number;
  planId?: string;
  errorMessage?: string;
}

