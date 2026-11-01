import pino, { type Logger } from "pino";
import {
  withTenantContext,
  Prisma,
  type AgentRun,
  type ToolExecution,
  type AgentPlan,
  type AgentPlanStep,
  type AgentConfirmation,
  type RiskTier as DbRiskTier,
} from "@eventflow/db";
import {
  type RunInspectorResponse,
  type RunInspectorRun,
  type RunInspectorToolExecution,
  type RunInspectorPlanStep,
  type RunInspectorConfirmationSummary,
  RiskTierEnum,
} from "@eventflow/shared";
import { AuditService } from "../../core/audit.service";
import type { SessionPrincipal } from "../../core/identity.resolver";

const logger: Logger = pino({ name: "run-inspector" });

// =============================================================
// ERROR CLASSES
// =============================================================

export class RunInspectorForbiddenError extends Error {
  public readonly code = "FORBIDDEN";
  public readonly statusCode = 403;
  constructor(message = "Principal lacks authority to inspect agent runs.") {
    super(message);
    this.name = "RunInspectorForbiddenError";
  }
}

export class RunInspectorNotFoundError extends Error {
  public readonly code = "NOT_FOUND";
  public readonly statusCode = 404;
  constructor(message = "The requested message or conversation was not found.") {
    super(message);
    this.name = "RunInspectorNotFoundError";
  }
}

export class RunInspectorTenantMismatchError extends Error {
  public readonly code = "CROSS_TENANT_VIOLATION";
  public readonly statusCode = 403;
  constructor(message = "Target conversation belongs to a different university tenant.") {
    super(message);
    this.name = "RunInspectorTenantMismatchError";
  }
}

// =============================================================
// RECURSIVE SANITIZATION CONSTANTS & LOGIC (Section 16 & 17)
// =============================================================

const SENSITIVE_KEY_REGEX =
  /(?:password|passwd|secret|api[_-]?key|bearer|token|auth|cookie|session|private[_-]?key|credential|signature|hash)/i;

const HEX_64_REGEX = /\b[0-9a-fA-F]{64}\b/g;
const SEC_TOK_REGEX = /sec-tok-[0-9a-fA-F-]+/g;
const BEARER_REGEX = /Bearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const API_KEY_REGEX = /\b(?:sk-[a-zA-Z0-9_-]{20,}|AIza[0-9A-Za-z-_]{35}|gsk_[a-zA-Z0-9]{20,})\b/g;
const SIGNED_URL_REGEX = /https?:\/\/[^\s]+\?(?:[^#\s]*&)?(?:Signature|X-Amz-Signature|sig|key)=[^\s&]+/gi;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

export interface SanitizeOptions {
  hasPiiRead: boolean;
  maxDepth?: number;
}

/**
 * Recursively sanitizes a string value according to security & privacy policies.
 */
function sanitizeStringValue(str: string, hasPiiRead: boolean): string {
  let result = str;

  // 1. Secrets & tokens (ALWAYS redacted regardless of permissions)
  result = result.replace(HEX_64_REGEX, "[CONFIRMATION_TOKEN_REDACTED]");
  result = result.replace(SEC_TOK_REGEX, "[CONFIRMATION_TOKEN_REDACTED]");
  result = result.replace(BEARER_REGEX, "Bearer [REDACTED]");
  result = result.replace(API_KEY_REGEX, "[API_KEY_REDACTED]");
  result = result.replace(SIGNED_URL_REGEX, "[SIGNED_URL_REDACTED]");

  // 2. Contact details (Masked if caller lacks pii.read permission)
  if (!hasPiiRead) {
    result = result.replace(EMAIL_REGEX, "[EMAIL_MASKED]");
    result = result.replace(PHONE_REGEX, "[PHONE_MASKED]");
  }

  // 3. String truncation guard (max 4096 chars per string field)
  if (result.length > 4096) {
    result = result.slice(0, 4096) + " ...[TRUNCATED]";
  }

  return result;
}

/**
 * Recursively sanitizes an arbitrary JSON structure (nested objects, arrays, primitives)
 * for safe inspection display without revealing private credentials or unauthorized PII.
 */
export function sanitizeToolPayload(payload: unknown, options: SanitizeOptions, currentDepth = 0): unknown {
  if (payload === null || payload === undefined) {
    return payload;
  }

  const maxDepth = options.maxDepth ?? 8;
  if (currentDepth > maxDepth) {
    return "[MAX_DEPTH_EXCEEDED]";
  }

  // String
  if (typeof payload === "string") {
    return sanitizeStringValue(payload, options.hasPiiRead);
  }

  // Primitive number, boolean, bigint
  if (typeof payload === "number" || typeof payload === "boolean") {
    return payload;
  }
  if (typeof payload === "bigint") {
    return payload.toString();
  }

  // Array
  if (Array.isArray(payload)) {
    const MAX_ITEMS = 100;
    const items = payload.slice(0, MAX_ITEMS).map((item) =>
      sanitizeToolPayload(item, options, currentDepth + 1),
    );
    if (payload.length > MAX_ITEMS) {
      items.push(`[... ${payload.length - MAX_ITEMS} more items truncated]`);
    }
    return items;
  }

  // Object
  if (typeof payload === "object") {
    const result: Record<string, unknown> = {};
    const entries = Object.entries(payload as Record<string, unknown>);
    const MAX_KEYS = 100;

    for (let i = 0; i < Math.min(entries.length, MAX_KEYS); i++) {
      const entry = entries[i];
      if (!entry) continue;
      const [key, value] = entry;

      // Sensitive key name -> Redact value immediately
      if (SENSITIVE_KEY_REGEX.test(key)) {
        result[key] = "[REDACTED_SECRET]";
        continue;
      }

      // If key represents contact info and caller lacks pii.read
      if (!options.hasPiiRead && /^(?:email|phone|contactNumber|phoneNumber)$/i.test(key)) {
        result[key] = "[EMAIL_OR_PHONE_MASKED]";
        continue;
      }

      result[key] = sanitizeToolPayload(value, options, currentDepth + 1);
    }

    if (entries.length > MAX_KEYS) {
      result["_truncated"] = `${entries.length - MAX_KEYS} additional properties omitted`;
    }

    return result;
  }

  return String(payload);
}

// =============================================================
// RUN INSPECTOR SERVICE
// =============================================================

export class RunInspectorService {
  /**
   * Evaluates if caller has explicit authority to inspect agent execution records.
   * Restricted to SuperAdmins, UniversityAdmins, or users with explicit audit.read / agent.inspect permissions.
   */
  public static isAuthorizedInspector(principal: SessionPrincipal): boolean {
    if (principal.isSuperAdmin) return true;
    if (principal.hasRole("SUPERADMIN") || principal.hasRole("UNIVERSITY_ADMIN")) return true;
    if (principal.hasPermission("agent.inspect") || principal.hasPermission("audit.read")) return true;
    return false;
  }

  /**
   * Resolves the provider identifier from recorded runtime metadata.
   * Does NOT guess provider from modelName alone, because model families like Qwen, Llama, and DeepSeek
   * can be served across multiple providers (Ollama, OpenRouter, etc.).
   * If historical provider information was not recorded, returns null (unknown/unavailable).
   */
  public static inferProviderFromModel(_modelName: string, promptVersion?: string | null): string | null {
    if (promptVersion) {
      const normalized = promptVersion.toLowerCase().trim();
      if (["ollama", "gemini", "openrouter", "mock"].includes(normalized)) {
        return normalized;
      }
      const match = normalized.match(/^(ollama|gemini|openrouter|mock)\b/);
      if (match && match[1]) {
        return match[1];
      }
    }
    // Historical provider info is unavailable: do NOT guess, return null.
    return null;
  }

  /**
   * Main inspection entrypoint:
   * Inspects AgentRun, Plan, Steps, ToolExecutions, and Confirmations for a specific message turn.
   */
  public static async inspectMessageRun(params: {
    principal: SessionPrincipal;
    conversationId: string;
    messageId: string;
  }): Promise<RunInspectorResponse> {
    const { principal, conversationId, messageId } = params;

    // 1. Strict Server-Side Authorization Check (Section 10)
    if (!this.isAuthorizedInspector(principal)) {
      logger.warn(
        { userId: principal.userId, conversationId, messageId },
        "Unauthorized run inspector access attempt denied.",
      );
      throw new RunInspectorForbiddenError(
        "You do not have permission to inspect AI agent execution records.",
      );
    }

    // 2. Validate Conversation Existence & Tenant Isolation (Section 10)
    const conversation = await withTenantContext(
      principal.universityId,
      (tx) => tx.conversation.findUnique({
        where: { id: conversationId },
        select: { id: true, universityId: true },
      }),
      { userId: principal.userId, membershipId: principal.membershipId },
    );

    if (!conversation) {
      throw new RunInspectorNotFoundError(`Conversation '${conversationId}' not found.`);
    }

    if (conversation.universityId !== principal.universityId && !principal.isSuperAdmin) {
      throw new RunInspectorTenantMismatchError();
    }

    // 3. Conversation Access Validation (Participant or Administrative Audit Scope)
    const isParticipant = await withTenantContext(
      principal.universityId,
      async (tx) => {
        const p = await tx.conversationParticipant.findFirst({
          where: { conversationId, userId: principal.userId },
          select: { id: true },
        });
        return Boolean(p);
      },
      { userId: principal.userId, membershipId: principal.membershipId },
    );

    const hasAdminOversight =
      principal.isSuperAdmin ||
      principal.hasRole("SUPERADMIN") ||
      principal.hasRole("UNIVERSITY_ADMIN");

    // Section 3.2: General audit.read or agent.inspect permission does NOT bypass conversation access
    // unless the caller holds actual administrative oversight (SUPERADMIN / UNIVERSITY_ADMIN) or is a participant.
    if (!isParticipant && !hasAdminOversight) {
      throw new RunInspectorForbiddenError(
        "You do not have access to messages in this conversation.",
      );
    }

    // 4. Retrieve Target Message
    const targetMessage = await withTenantContext(
      principal.universityId,
      (tx) => tx.message.findFirst({
        where: { id: messageId, conversationId },
        select: {
          id: true,
          senderType: true,
          content: true,
          replyToMessageId: true,
          messageMetadata: true,
          createdAt: true,
        },
      }),
      { userId: principal.userId, membershipId: principal.membershipId },
    );

    if (!targetMessage) {
      throw new RunInspectorNotFoundError(
        `Message '${messageId}' not found in conversation '${conversationId}'.`,
      );
    }

    // 5. Authoritatively Resolve Associated AgentRun (Section 9)
    let associatedRunId: string | null = null;

    if (
      targetMessage.messageMetadata &&
      typeof targetMessage.messageMetadata === "object" &&
      !Array.isArray(targetMessage.messageMetadata)
    ) {
      const meta = targetMessage.messageMetadata as Record<string, unknown>;
      if (typeof meta.agentRunId === "string" && meta.agentRunId.trim().length > 0) {
        associatedRunId = meta.agentRunId.trim();
      }
    }

    // If message is an assistant message without direct agentRunId, check its replyTo parent
    if (!associatedRunId && targetMessage.replyToMessageId) {
      const parentMessage = await withTenantContext(
        principal.universityId,
        (tx) => tx.message.findFirst({
          where: { id: targetMessage.replyToMessageId!, conversationId },
          select: { messageMetadata: true },
        }),
        { userId: principal.userId, membershipId: principal.membershipId },
      );

      if (
        parentMessage?.messageMetadata &&
        typeof parentMessage.messageMetadata === "object" &&
        !Array.isArray(parentMessage.messageMetadata)
      ) {
        const parentMeta = parentMessage.messageMetadata as Record<string, unknown>;
        if (typeof parentMeta.agentRunId === "string" && parentMeta.agentRunId.trim().length > 0) {
          associatedRunId = parentMeta.agentRunId.trim();
        }
      }
    }

    // If no associated run is found, return clean empty runs list (Section 22)
    if (!associatedRunId) {
      return {
        status: "ok",
        messageId,
        conversationId,
        runs: [],
        inspectedAt: new Date().toISOString(),
      };
    }

    // 6. Query Persisted AgentRun with Relations (Plans, Steps, ToolExecutions, Confirmations)
    const agentRun = await withTenantContext(
      principal.universityId,
      (tx) => tx.agentRun.findFirst({
        where: { id: associatedRunId!, universityId: conversation.universityId },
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
          toolExecutions: {
            orderBy: { executedAt: "asc" },
          },
          confirmations: {
            orderBy: { createdAt: "asc" },
          },
        },
      }),
      { userId: principal.userId, membershipId: principal.membershipId },
    );

    if (!agentRun) {
      return {
        status: "ok",
        messageId,
        conversationId,
        runs: [],
        inspectedAt: new Date().toISOString(),
      };
    }

    // 7. Calculate Deterministic Latencies (Section 13)
    const startedAtTime = agentRun.startedAt ? agentRun.startedAt.getTime() : null;
    const completedAtTime = agentRun.completedAt ? agentRun.completedAt.getTime() : null;

    let totalWallClockMs: number | null = agentRun.executionTimeMs ?? null;
    if (totalWallClockMs === null && startedAtTime && completedAtTime) {
      totalWallClockMs = Math.max(0, completedAtTime - startedAtTime);
    }

    // Calculate Human Confirmation Waiting Time
    let confirmationWaitingMs = 0;
    const nowMs = Date.now();
    for (const conf of agentRun.confirmations) {
      const confCreated = conf.createdAt.getTime();
      let confResolved: number;
      if (conf.decidedAt) {
        confResolved = conf.decidedAt.getTime();
      } else if (conf.status === "PENDING" && nowMs < conf.expiresAt.getTime()) {
        confResolved = nowMs;
      } else {
        confResolved = conf.expiresAt.getTime();
      }
      const waitingSpan = Math.max(0, confResolved - confCreated);
      confirmationWaitingMs += waitingSpan;
    }

    const activeExecutionMs =
      totalWallClockMs !== null
        ? Math.max(0, totalWallClockMs - (confirmationWaitingMs > 0 ? confirmationWaitingMs : 0))
        : null;

    // 8. Sanitize Tool Execution JSON (Section 16 & 17)
    const hasPiiRead = principal.hasPermission("pii.read");
    const sanitizedToolExecutions: RunInspectorToolExecution[] = agentRun.toolExecutions.map((te) => {
      const rawInput = te.toolInput as unknown;
      const rawOutput = te.toolOutput as unknown;

      const sanitizedInput = sanitizeToolPayload(rawInput, { hasPiiRead }) as Record<string, unknown> | null;
      const sanitizedOutput = rawOutput !== null
        ? (sanitizeToolPayload(rawOutput, { hasPiiRead }) as Record<string, unknown> | null)
        : null;

      return {
        id: te.id,
        name: te.toolName,
        status: te.isSuccess ? "SUCCESS" : "FAILED",
        riskTier: te.riskTier,
        durationMs: te.durationMs ?? null,
        executedAt: te.executedAt.toISOString(),
        stepId: te.stepId ?? null,
        confirmationId: te.confirmationId ?? null,
        input: sanitizedInput,
        output: sanitizedOutput,
        errorCode: te.errorCode ?? null,
      };
    });

    // 9. Map Plan Steps (Section 18)
    const activePlan = agentRun.plans.length > 0 ? agentRun.plans[0] : null;
    const planSteps: RunInspectorPlanStep[] = activePlan
      ? activePlan.steps.map((st) => ({
          id: st.id,
          stepNumber: st.stepNumber,
          actionType: st.actionType,
          description: st.description,
          status: st.status,
          executedAt: st.executedAt ? st.executedAt.toISOString() : null,
        }))
      : [];

    // 10. Map Confirmations (Never expose raw tokens or hashes!)
    const sanitizedConfirmations: RunInspectorConfirmationSummary[] = agentRun.confirmations.map((c) => ({
      id: c.id,
      toolName: c.toolName,
      riskTier: c.riskTier,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
      decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
      expiresAt: c.expiresAt.toISOString(),
    }));

    // 11. Provider & Model Observability
    const provider = this.inferProviderFromModel(agentRun.modelName, agentRun.promptVersion);
    const specialists = [agentRun.agentType || "planner"];

    const runDTO: RunInspectorRun = {
      id: agentRun.id,
      status: agentRun.status,
      provider,
      modelName: agentRun.modelName,
      fastModelName: null,
      reasoningModelName: agentRun.modelName,
      specialists,
      timing: {
        startedAt: agentRun.startedAt ? agentRun.startedAt.toISOString() : null,
        completedAt: agentRun.completedAt ? agentRun.completedAt.toISOString() : null,
        durationMs: totalWallClockMs,
        activeExecutionMs,
        confirmationWaitingMs: confirmationWaitingMs > 0 ? confirmationWaitingMs : 0,
      },
      usage: {
        promptTokens: agentRun.promptTokens ?? null,
        completionTokens: agentRun.completionTokens ?? null,
        totalTokens: agentRun.totalTokens ?? null,
        estimatedCost: provider === "ollama" ? 0 : null,
      },
      errorMessage: agentRun.errorMessage ?? null,
      plan: activePlan
        ? {
            id: activePlan.id,
            goal: activePlan.goal,
            status: activePlan.status,
            steps: planSteps,
          }
        : null,
      toolExecutions: sanitizedToolExecutions,
      confirmations: sanitizedConfirmations,
    };

    // 12. Audit Logging of Authorized Run Inspection (Section 7)
    try {
      await AuditService.record({
        action: "agent.inspect",
        entityType: "AgentRun",
        entityId: agentRun.id,
        principal,
        universityId: conversation.universityId,
        newValues: {
          messageId,
          conversationId,
          toolExecutionCount: sanitizedToolExecutions.length,
          status: agentRun.status,
        },
      });
    } catch (auditErr) {
      logger.warn({ auditErr, agentRunId: agentRun.id }, "Non-blocking audit log record failed for run inspector.");
    }

    return {
      status: "ok",
      messageId,
      conversationId,
      runs: [runDTO],
      inspectedAt: new Date().toISOString(),
    };
  }
}
