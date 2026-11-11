import crypto from "node:crypto";
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import {
  withTenantContext,
  Prisma,
  RiskTier,
  ConfirmationStatus,
  ActorType,
  type ClubRole,
  type ToolExecution,
  type AgentConfirmation,
} from "@eventflow/db";
import type { UiPayloadCard, ConfirmationCardData } from "@eventflow/shared";
import {
  PolicyEngine,
  PolicyDenialError,
  PolicyDenialCode,
  type PolicyCheckRequest,
  type PolicyDecision,
} from "./policy-engine";
import { AgentConfirmationService, type ConfirmationSummary } from "./confirmation.service";
import { IdempotencyService } from "./idempotency.service";
import { AuditService, sanitizeAuditJson } from "./audit.service";
import type { StateMachineEnumName } from "./state-machines";
import type { SessionPrincipal } from "./identity.resolver";
import { EntityResolutionRequiredError, type EntityResolutionResult } from "./entity-resolver";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(val?: string | null): boolean {
  return typeof val === "string" && UUID_REGEX.test(val);
}

// =============================================================
// SPECIALIST TYPES & DOMAIN ROLES
// =============================================================

export const SpecialistType = {
  EVENT_OPERATIONS: "EVENT_OPERATIONS_SPECIALIST",
  APPROVALS_GOVERNANCE: "APPROVALS_GOVERNANCE_SPECIALIST",
  VENUE_LOGISTICS: "VENUE_LOGISTICS_SPECIALIST",
  FINANCE_SETTLEMENT: "FINANCE_SETTLEMENT_SPECIALIST",
  COMMUNICATIONS: "COMMUNICATIONS_SPECIALIST",
  ATTENDEE_EXPERIENCE: "ATTENDEE_EXPERIENCE_SPECIALIST",
} as const;

export type SpecialistType = (typeof SpecialistType)[keyof typeof SpecialistType] | (string & {});

// =============================================================
// CUSTOM ERRORS
// =============================================================

export class ToolRegistryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolRegistryError";
  }
}

export class ToolNotFoundError extends ToolRegistryError {
  public readonly toolName: string;

  constructor(toolName: string) {
    super(`Tool '${toolName}' not found in registry.`);
    this.name = "ToolNotFoundError";
    this.toolName = toolName;
  }
}

export class ToolAlreadyRegisteredError extends ToolRegistryError {
  public readonly toolName: string;

  constructor(toolName: string) {
    super(`Tool '${toolName}' is already registered in the registry.`);
    this.name = "ToolAlreadyRegisteredError";
    this.toolName = toolName;
  }
}

export class ToolInputValidationError extends ToolRegistryError {
  public readonly toolName: string;
  public readonly zodError: z.ZodError;

  constructor(toolName: string, zodError: z.ZodError) {
    const formatted = zodError.errors
      .map((e) => `${e.path.join(".") || "root"}: ${e.message}`)
      .join("; ");
    super(`Input validation failed for tool '${toolName}': ${formatted}`);
    this.name = "ToolInputValidationError";
    this.toolName = toolName;
    this.zodError = zodError;
  }
}

export class ToolConfirmationRequiredError extends ToolRegistryError {
  public readonly toolName: string;
  public readonly riskTier: RiskTier;
  public readonly confirmationToken: string;
  public readonly confirmationId: string;

  constructor(
    toolName: string,
    riskTier: RiskTier,
    confirmationToken: string,
    confirmationId: string,
  ) {
    super(
      `Tool '${toolName}' (Tier ${riskTier}) requires human confirmation before execution.`,
    );
    this.name = "ToolConfirmationRequiredError";
    this.toolName = toolName;
    this.riskTier = riskTier;
    this.confirmationToken = confirmationToken;
    this.confirmationId = confirmationId;
  }
}

export class ToolExecutionFailedError extends ToolRegistryError {
  public readonly toolName: string;
  public readonly causeError: unknown;

  constructor(toolName: string, causeError: unknown) {
    const msg = causeError instanceof Error ? causeError.message : String(causeError);
    super(`Execution of tool '${toolName}' failed: ${msg}`);
    this.name = "ToolExecutionFailedError";
    this.toolName = toolName;
    this.causeError = causeError;
  }
}

// =============================================================
// INTERFACES & SCHEMAS
// =============================================================

export interface ToolScopeRequirements {
  targetUniversityId?: string | null;
  targetDepartmentId?: string | null;
  targetClubId?: string | null;
  requiredClubRoles?: ClubRole[];
  targetEventId?: string | null;
  targetTeamId?: string | null;
  targetEntityUserId?: string | null;
  targetEntityMembershipId?: string | null;
}

export interface ToolStateCheckRequirements {
  machineName: StateMachineEnumName;
  currentStatus: string;
  targetStatus: string;
}

export interface ToolApprovalCheckRequirements {
  assignedMembershipId?: string | null;
  assignedRoleCode?: string | null;
}

export interface ToolDefinition<TInput = any, TOutput = any> {
  /**
   * Unique identifier of the tool (e.g. 'events_create_draft', 'venues_reserve_space')
   */
  name: string;

  /**
   * Specialist agent owning this tool
   */
  specialist: SpecialistType | string;

  /**
   * Detailed description explaining the purpose, constraints, and return values to the LLM
   */
  description: string;

  /**
   * Zod input schema used for parameter validation and JSON Schema export
   */
  zodInputSchema: z.ZodType<TInput>;

  /**
   * RBAC permission code required by PolicyEngine (e.g. 'event.create', 'budget.manage').
   * Null or omitted if unpermissioned or self-service.
   */
  permissionCode?: string | null;

  /**
   * Risk tier classification (T0=read, T1=reversible draft, T2=resource committing, T3=money/destructive/approvals)
   */
  riskTier: RiskTier;

  /**
   * Governance rule (Rule D6): Approval decisions and human-only actions must never be performed autonomously by an AI agent.
   */
  isHumanOnly?: boolean;

  /**
   * Self-service rule: Caller can manage their own entities without administrative permissions.
   */
  isSelfService?: boolean;

  /**
   * Optional dynamic state transition guard resolver
   */
  stateCheck?: (input: TInput) => ToolStateCheckRequirements | null;

  /**
   * Optional dynamic scope resolver for tenant, department, club, team, or event isolation
   */
  scopeResolver?: (input: TInput, principal: SessionPrincipal) => ToolScopeRequirements | null;

  /**
   * Optional dynamic approval assignee / delegatee check resolver
   */
  approvalCheck?: (
    input: TInput,
    principal: SessionPrincipal,
  ) => ToolApprovalCheckRequirements | null;

  /**
   * Optional custom summary generator for confirmation cards on T2/T3 actions
   */
  summaryBuilder?: (input: TInput, principal: SessionPrincipal) => Partial<ConfirmationSummary>;

  /** Domain preflight before a protected action is presented for confirmation. */
  beforeConfirmation?: (principal: SessionPrincipal, input: TInput) => Promise<void>;
  /** Resolve human references to canonical, verified identifiers before policy and confirmation. */
  resolveInput?: (
    principal: SessionPrincipal,
    input: TInput,
    options?: ExecuteToolOptions,
  ) => Promise<TInput>;
  canonicalInputSchema?: z.ZodType<any>;

  /**
   * Typed execution handler.
   * Note: Per Rule D3, tools must NEVER import or call prisma directly.
   * Per Rule D4, universityId / actorUserId are injected from principal.
   */
  execute: (
    principal: SessionPrincipal,
    input: TInput,
    tx?: Prisma.TransactionClient,
    context?: { confirmationId: string | null },
  ) => Promise<TOutput>;
}

export interface ExecuteToolOptions<TInput = unknown> {
  name: string;
  principal: SessionPrincipal;
  input: unknown;
  actorType?: ActorType;
  agentRunId?: string;
  conversationId?: string;
  stepId?: string;
  stepNumber?: number;
  confirmationToken?: string;
  idempotencyKey?: string;
  correlationId?: string;
  tx?: Prisma.TransactionClient;
  skipPolicyCheck?: boolean;
  skipIdempotency?: boolean;
  throwOnConfirmationRequired?: boolean;
  /** ConfirmationService owns evidence when executing inside its transaction. */
  suppressEvidence?: boolean;
}

export interface ToolExecutionSuccess<TOutput = unknown> {
  status: "SUCCESS";
  toolName: string;
  riskTier: RiskTier;
  data: TOutput;
  toolExecutionId?: string;
  durationMs: number;
}

export interface ToolExecutionConfirmationRequired {
  status: "CONFIRMATION_REQUIRED";
  toolName: string;
  riskTier: RiskTier;
  confirmationId: string;
  confirmationToken: string;
  card: UiPayloadCard<ConfirmationCardData>;
  summary: Record<string, unknown>;
  message: string;
  payloadHash: string;
}

export interface ToolExecutionResolutionRequired {
  status: "RESOLUTION_REQUIRED";
  toolName: string;
  riskTier: RiskTier;
  resolution: Exclude<EntityResolutionResult, { status: "RESOLVED" }>;
}

export type ToolExecutionResult<TOutput = unknown> =
  ToolExecutionSuccess<TOutput> | ToolExecutionConfirmationRequired | ToolExecutionResolutionRequired;

// =============================================================
// LLM SCHEMA EXPORT INTERFACES
// =============================================================

export interface ToolJsonSchema {
  name: string;
  specialist: string;
  description: string;
  riskTier: RiskTier;
  permissionCode: string | null;
  isHumanOnly: boolean;
  isSelfService: boolean;
  parameters: Record<string, unknown>;
}

export interface GeminiFunctionDeclaration {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, unknown>;
    required?: string[];
    [key: string]: unknown;
  };
}

export interface OpenAiToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      required?: string[];
      additionalProperties?: boolean;
      [key: string]: unknown;
    };
  };
}

// =============================================================
// SCHEMA HELPERS
// =============================================================

/**
 * Extracts and cleans standard JSON Schema from a Zod schema for LLM function calling.
 * Strips outer `$schema` tags and inlines nested references.
 */
export function cleanJsonSchema(zodSchema: z.ZodType<any>): Record<string, unknown> {
  const raw = zodToJsonSchema(zodSchema, {
    $refStrategy: "none",
  }) as Record<string, unknown>;

  const { $schema, ...clean } = raw;
  if (!clean.type) {
    clean.type = "object";
  }
  return clean;
}

/**
 * Type-safe helper for defining tools with automatic type inference
 */
export function defineTool<TInput, TOutput>(
  tool: ToolDefinition<TInput, TOutput>,
): ToolDefinition<TInput, TOutput> {
  return tool;
}

// =============================================================
// TOOL REGISTRY CLASS
// =============================================================

export class ToolRegistry {
  private readonly tools = new Map<string, ToolDefinition<any, any>>();

  private withPrincipalDb<T>(
    principal: SessionPrincipal,
    tx: Prisma.TransactionClient | undefined,
    callback: (client: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    if (tx) return callback(tx);
    return withTenantContext(principal.universityId, callback, {
      userId: principal.userId,
      membershipId: principal.membershipId,
    });
  }

  /**
   * Registers a single tool into the registry.
   * Throws ToolAlreadyRegisteredError if a tool with the same name already exists.
   */
  register<TInput = any, TOutput = any>(tool: ToolDefinition<TInput, TOutput>): void {
    if (this.tools.has(tool.name)) {
      throw new ToolAlreadyRegisteredError(tool.name);
    }
    this.tools.set(tool.name, tool);
  }

  /**
   * Registers multiple tools into the registry.
   */
  registerMany(tools: ToolDefinition<any, any>[]): void {
    for (const tool of tools) {
      this.register(tool);
    }
  }

  /**
   * Retrieves a tool definition by name, or undefined if not found.
   */
  get<TInput = any, TOutput = any>(name: string): ToolDefinition<TInput, TOutput> | undefined {
    return this.tools.get(name);
  }

  /**
   * Retrieves a tool definition by name, or throws ToolNotFoundError if not found.
   */
  getOrThrow<TInput = any, TOutput = any>(name: string): ToolDefinition<TInput, TOutput> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new ToolNotFoundError(name);
    }
    return tool;
  }

  /**
   * Checks whether a tool name is registered.
   */
  has(name: string): boolean {
    return this.tools.has(name);
  }

  /**
   * Returns all registered tool definitions.
   */
  getAll(): ToolDefinition<any, any>[] {
    return Array.from(this.tools.values());
  }

  /**
   * Returns all tools registered for a specific specialist agent.
   */
  getBySpecialist(specialist: SpecialistType | string): ToolDefinition<any, any>[] {
    return Array.from(this.tools.values()).filter((tool) => tool.specialist === specialist);
  }

  /**
   * Unregisters a tool by name. Returns true if removed, false if not found.
   */
  unregister(name: string): boolean {
    return this.tools.delete(name);
  }

  /**
   * Clears all registered tools (useful for unit testing isolation).
   */
  clear(): void {
    this.tools.clear();
  }

  /**
   * Exports full JSON Schemas with metadata for all tools (or filtered by specialist).
   */
  exportJsonSchemas(specialist?: SpecialistType | string): ToolJsonSchema[] {
    const list = specialist ? this.getBySpecialist(specialist) : this.getAll();
    return list.map((tool) => ({
      name: tool.name,
      specialist: tool.specialist,
      description: tool.description,
      riskTier: tool.riskTier,
      permissionCode: tool.permissionCode ?? null,
      isHumanOnly: Boolean(tool.isHumanOnly),
      isSelfService: Boolean(tool.isSelfService),
      parameters: cleanJsonSchema(tool.zodInputSchema),
    }));
  }

  /**
   * Exports Gemini-compatible FunctionDeclaration objects for all tools (or filtered by specialist).
   */
  exportGeminiDeclarations(specialist?: SpecialistType | string): GeminiFunctionDeclaration[] {
    const list = specialist ? this.getBySpecialist(specialist) : this.getAll();
    return list.map((tool) => {
      const cleanSchema = cleanJsonSchema(tool.zodInputSchema);
      const properties = (cleanSchema.properties as Record<string, unknown>) ?? {};
      const required = Array.isArray(cleanSchema.required)
        ? (cleanSchema.required as string[])
        : undefined;

      return {
        name: tool.name,
        description: tool.description,
        parameters: {
          ...cleanSchema,
          type: "OBJECT",
          properties,
          ...(required ? { required } : {}),
        },
      };
    });
  }

  /**
   * Exports OpenAI-compatible tool definitions ({ type: "function", function: ... })
   * for all tools (or filtered by specialist).
   */
  exportOpenAiTools(specialist?: SpecialistType | string): OpenAiToolDefinition[] {
    const list = specialist ? this.getBySpecialist(specialist) : this.getAll();
    return list.map((tool) => ({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description,
        parameters: cleanJsonSchema(tool.zodInputSchema) as any,
      },
    }));
  }

  /**
   * Complete tool execution pipeline:
   * 1. Resolves tool by name (throws ToolNotFoundError if missing).
   * 2. Validates raw input using zodInputSchema (throws ToolInputValidationError on failure).
   * 3. Evaluates 8-step authorization policy via PolicyEngine (RBAC, scope, state guard, risk tier).
   * 4. For T2/T3 tools called by an agent without confirmation token:
   *    - Creates an AgentConfirmation row in DB with canonical SHA-256 hash.
   *    - Pauses the AgentRun to AWAITING_CONFIRMATION.
   *    - Generates a UI CONFIRMATION_CARD.
   *    - Returns CONFIRMATION_REQUIRED (or throws ToolConfirmationRequiredError if requested).
   * 5. Wraps in IdempotencyService if idempotency key is present or derived.
   * 6. Executes the domain tool handler.
   * 7. Creates ToolExecution row in DB (if agentRunId provided).
   * 8. Records AuditLog entry for Tier T1, T2, T3 tools.
   */
  async execute<TInput = any, TOutput = any>(
    options: ExecuteToolOptions<TInput>,
  ): Promise<ToolExecutionResult<TOutput>> {
    // 1. Tool Lookup
    const tool = this.get<TInput, TOutput>(options.name);
    if (!tool) {
      throw new ToolNotFoundError(options.name);
    }

    // 2. Input Validation
    const parseResult = tool.zodInputSchema.safeParse(options.input);
    if (!parseResult.success) {
      throw new ToolInputValidationError(tool.name, parseResult.error);
    }
    let validatedInput = parseResult.data;
    if (tool.resolveInput) {
      if (!options.skipPolicyCheck) {
        PolicyEngine.assertAuthorized({
          principal: options.principal,
          action: tool.name,
          requiredPermission: tool.permissionCode,
          riskTier: RiskTier.T0,
          isSelfService: tool.isSelfService,
          targetUniversityId: options.principal.universityId,
          targetEntityUserId: tool.isSelfService ? options.principal.userId : undefined,
        });
      }
      try {
        validatedInput = await tool.resolveInput(options.principal, validatedInput, options);
      } catch (error) {
        if (error instanceof EntityResolutionRequiredError) {
          return { status: "RESOLUTION_REQUIRED", toolName: tool.name,
            riskTier: tool.riskTier, resolution: error.result };
        }
        throw error;
      }
      if (tool.canonicalInputSchema) {
        const canonical = tool.canonicalInputSchema.safeParse(validatedInput);
        if (!canonical.success) throw new ToolInputValidationError(tool.name, canonical.error);
        validatedInput = canonical.data;
      }
    }

    let confirmedId: string | null = null;
    if (options.confirmationToken && (tool.riskTier === RiskTier.T2 || tool.riskTier === RiskTier.T3)) {
      const confirmation = await this.withPrincipalDb(options.principal, options.tx, (client) =>
        client.agentConfirmation.findFirst({
          where: {
            confirmationToken: options.confirmationToken,
            universityId: options.principal.universityId,
            toolName: tool.name,
            riskTier: tool.riskTier,
            status: ConfirmationStatus.CONFIRMED,
            decidedByMembershipId: options.principal.membershipId,
            expiresAt: { gt: new Date() },
            agentRun: {
              actorUserId: options.principal.userId,
              actorMembershipId: options.principal.membershipId,
              ...(options.agentRunId ? { id: options.agentRunId } : {}),
            },
          },
          select: { id: true, toolPayload: true, payloadHash: true },
        }),
      );
      const hash = AgentConfirmationService.computePayloadHash(validatedInput);
      if (!confirmation || confirmation.payloadHash !== hash ||
          AgentConfirmationService.computePayloadHash(confirmation.toolPayload) !== hash) {
        throw new ToolRegistryError("A matching, unexpired human confirmation is required.");
      }
      confirmedId = confirmation.id;
    }

    // 3. Determine Actor Type
    const actorType = options.actorType ?? (options.agentRunId ? ActorType.AGENT : ActorType.USER);

    // 4. Policy & Governance Evaluation
    if (!options.skipPolicyCheck) {
      const scope = tool.scopeResolver
        ? tool.scopeResolver(validatedInput, options.principal)
        : null;
      const stateCheck = tool.stateCheck ? tool.stateCheck(validatedInput) : null;
      const approvalCheck = tool.approvalCheck
        ? tool.approvalCheck(validatedInput, options.principal)
        : null;

      const checkRequest: PolicyCheckRequest = {
        principal: options.principal,
        action: tool.name,
        toolName: tool.name,
        requiredPermission: tool.permissionCode,
        riskTier: tool.riskTier,
        actorType,
        isHumanOnly: tool.isHumanOnly,
        isSelfService: tool.isSelfService,
        confirmationToken: options.confirmationToken,
        idempotencyKey: options.idempotencyKey,
        correlationId: options.correlationId,
        targetUniversityId: scope?.targetUniversityId,
        targetDepartmentId: scope?.targetDepartmentId,
        targetClubId: scope?.targetClubId,
        requiredClubRoles: scope?.requiredClubRoles,
        targetEventId: scope?.targetEventId,
        targetTeamId: scope?.targetTeamId,
        targetEntityUserId: scope?.targetEntityUserId,
        targetEntityMembershipId: scope?.targetEntityMembershipId,
        stateCheck,
        approvalCheck,
      };

      const decision = PolicyEngine.evaluate(checkRequest);

      if (!decision.allowed) {
        if (decision.requiresConfirmation) {
          // Tier T2 / T3 called by Agent without confirmation token
          if (options.conversationId && options.agentRunId) {
            await tool.beforeConfirmation?.(options.principal, validatedInput);
            const summaryOverrides = tool.summaryBuilder
              ? tool.summaryBuilder(validatedInput, options.principal)
              : undefined;

            const confirmation = await AgentConfirmationService.createConfirmation({
              universityId: options.principal.universityId,
              conversationId: options.conversationId,
              agentRunId: options.agentRunId,
              stepId: options.stepId,
              toolName: tool.name,
              riskTier: tool.riskTier,
              toolPayload: validatedInput as Record<string, unknown>,
              summary: summaryOverrides,
              tx: options.tx,
            });

            const card = AgentConfirmationService.buildUiCard(confirmation);

            if (options.throwOnConfirmationRequired) {
              throw new ToolConfirmationRequiredError(
                tool.name,
                tool.riskTier,
                confirmation.confirmationToken,
                confirmation.id,
              );
            }

            return {
              status: "CONFIRMATION_REQUIRED",
              toolName: tool.name,
              riskTier: tool.riskTier,
              confirmationId: confirmation.id,
              confirmationToken: confirmation.confirmationToken,
              card,
              summary: confirmation.summary as Record<string, unknown>,
              payloadHash: confirmation.payloadHash,
              message: `Tier ${tool.riskTier} tool '${tool.name}' requires user confirmation before execution.`,
            };
          } else {
            // Missing conversationId or agentRunId to create confirmation
            throw new PolicyDenialError(decision.violation!);
          }
        } else {
          // Standard authorization denial
          throw new PolicyDenialError(decision.violation!);
        }
      }
    }

    // 5. Derive Idempotency Key
    let idempotencyKey = options.idempotencyKey;
    if (!idempotencyKey && options.agentRunId && options.stepNumber !== undefined) {
      idempotencyKey = `tool:${options.agentRunId}:${options.stepNumber}:${tool.name}`;
    }

    // 6. Execution Worker
    const runExecution = async (): Promise<ToolExecutionSuccess<TOutput>> => {
      const startTime = Date.now();
      let output: TOutput;
      let confirmationId: string | null = confirmedId;

      // Link confirmation if token provided
      if (options.confirmationToken && !confirmationId) {
        try {
          const conf = await this.withPrincipalDb(options.principal, options.tx, (client) => client.agentConfirmation.findFirst({
            where: { confirmationToken: options.confirmationToken },
            select: { id: true },
          }));
          if (conf) {
            confirmationId = conf.id;
          }
        } catch {
          // Non-fatal if confirmation lookup fails
        }
      }

      try {
        output = await tool.execute(options.principal, validatedInput, options.tx, { confirmationId });
      } catch (execError) {
        const durationMs = Date.now() - startTime;

        // If agentRunId provided, record failed ToolExecution in DB
      if (options.agentRunId && !options.suppressEvidence) {
        try {
          const agentRunId = options.agentRunId;
          const failedKey =
              idempotencyKey ??
              `tool:fail:${agentRunId}:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`;
            await this.withPrincipalDb(options.principal, options.tx, (client) => client.toolExecution.create({
              data: {
                universityId: options.principal.universityId,
                agentRunId,
                stepId: options.stepId ?? null,
                confirmationId,
                idempotencyKey: failedKey.slice(0, 255),
                toolName: tool.name.slice(0, 100),
                riskTier: tool.riskTier,
                toolInput: (sanitizeAuditJson(validatedInput) as Prisma.InputJsonValue) ?? {},
                toolOutput: Prisma.JsonNull,
                isSuccess: false,
                errorCode: execError instanceof Error ? execError.name.slice(0, 100) : "FAILED",
                durationMs,
              },
            }));
          } catch (logErr) {
            console.warn(`Failed to log failed tool execution for '${tool.name}':`, logErr);
          }
        }

        throw new ToolExecutionFailedError(tool.name, execError);
      }

      const durationMs = Date.now() - startTime;
      let toolExecutionId: string | undefined;

      // If agentRunId provided, record successful ToolExecution in DB
      if (options.agentRunId && !options.suppressEvidence) {
        try {
          const agentRunId = options.agentRunId;
          const execKey =
            idempotencyKey ??
            `tool:${agentRunId}:${options.stepNumber ?? Date.now()}:${tool.name}:${crypto.randomUUID().slice(0, 8)}`;
          const execution = await this.withPrincipalDb(options.principal, options.tx, (client) => client.toolExecution.create({
            data: {
              universityId: options.principal.universityId,
              agentRunId,
              stepId: options.stepId ?? null,
              confirmationId,
              idempotencyKey: execKey.slice(0, 255),
              toolName: tool.name.slice(0, 100),
              riskTier: tool.riskTier,
              toolInput: (sanitizeAuditJson(validatedInput) as Prisma.InputJsonValue) ?? {},
              toolOutput: (sanitizeAuditJson(output) as Prisma.InputJsonValue) ?? Prisma.JsonNull,
              isSuccess: true,
              durationMs,
            },
          }));
          toolExecutionId = execution.id;
        } catch (logErr) {
          console.warn(`Failed to log successful tool execution for '${tool.name}':`, logErr);
        }
      }

      // Rule D5: T1, T2, T3 write AuditLog
      if (!options.suppressEvidence && tool.riskTier !== RiskTier.T0 && isUuid(options.principal.universityId)) {
        try {
          const actorMembershipId = isUuid(options.principal.membershipId)
            ? options.principal.membershipId
            : undefined;
          const userId = isUuid(options.principal.userId) ? options.principal.userId : undefined;

          await AuditService.record({
            universityId: options.principal.universityId,
            userId,
            actorMembershipId,
            actorType,
            action: `tool.${tool.name}`,
            entityType: "ToolExecution",
            entityId: isUuid(toolExecutionId) ? toolExecutionId : undefined,
            agentRunId: options.agentRunId,
            correlationId: options.correlationId,
            newValues: {
              toolName: tool.name,
              riskTier: tool.riskTier,
              input: sanitizeAuditJson(validatedInput),
              output: sanitizeAuditJson(output),
            },
            tx: options.tx,
          });
        } catch (auditErr) {
          console.warn(`Failed to write AuditLog for tool '${tool.name}':`, auditErr);
        }
      }

      return {
        status: "SUCCESS",
        toolName: tool.name,
        riskTier: tool.riskTier,
        data: output,
        durationMs,
        toolExecutionId,
      };
    };

    // 7. Idempotency Wrapping
    if (idempotencyKey && !options.skipIdempotency) {
      const idempotentResult = await IdempotencyService.execute<ToolExecutionSuccess<TOutput>>(
        {
          idempotencyKey,
          requestPath: `tool:${tool.name}`,
          requestParams: validatedInput as Record<string, unknown>,
          userId: isUuid(options.principal.userId) ? options.principal.userId : undefined,
          universityId: options.principal.universityId,
          validateParams: true,
        },
        runExecution,
      );
      return idempotentResult.result;
    }

    return await runExecution();
  }

  /**
   * Helper that executes a tool and returns the data directly.
   * Throws ToolConfirmationRequiredError if confirmation is required,
   * or standard errors on policy / input / execution failure.
   */
  async executeDirect<TInput = any, TOutput = any>(
    name: string,
    principal: SessionPrincipal,
    input: TInput,
    tx?: Prisma.TransactionClient,
  ): Promise<TOutput> {
    const result = await this.execute<TInput, TOutput>({
      name,
      principal,
      input,
      tx,
      throwOnConfirmationRequired: true,
    });

    if (result.status === "CONFIRMATION_REQUIRED") {
      throw new ToolConfirmationRequiredError(
        name,
        result.riskTier,
        result.confirmationToken,
        result.confirmationId,
      );
    }

    if (result.status === "RESOLUTION_REQUIRED") {
      throw new EntityResolutionRequiredError(result.resolution);
    }

    return result.data;
  }
}

// =============================================================
// GLOBAL SINGLETON REGISTRY
// =============================================================

export const toolRegistry = new ToolRegistry();
