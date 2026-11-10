import pino from "pino";
import crypto from "node:crypto";
import { RiskTier } from "@eventflow/db";
import { type ILlmGateway, llmGateway as defaultLlmGateway } from "./llm-gateway";
import type { LlmMessage, LlmRequest, LlmToolDeclaration, LlmUsage } from "./llm/types";
import { toolDefinitionToLlmDeclaration } from "./llm/tool-schema";
import { sanitizeModelHistoryContent } from "./context-builder";
import {
  type SpecialistRegistry,
  specialistRegistry as defaultSpecialistRegistry,
} from "../specialists/specialist.registry";
import type { SpecialistId } from "../specialists/specialist.types";
import { type ToolRegistry, toolRegistry as defaultToolRegistry, type ToolDefinition } from "./tool-registry";
import {
  type IntentRouterInput,
  type IntentRouterOptions,
  type IntentRouteResult,
  type IntentClassification,
  type RouteDiagnostics,
} from "./intent-router.types";
import {
  IntentRouterInputSchema,
  IntentClassificationSchema,
  CANONICAL_SPECIALIST_IDS,
} from "./intent-router.schemas";
import { buildIntentRouterSystemPrompt } from "./intent-router.prompt";
import { LlmGatewayError } from "./llm/errors";

const logger = pino({
  name: "intent-router",
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
});

export interface IntentRouterDependencies {
  llmGateway?: ILlmGateway;
  specialistRegistry?: SpecialistRegistry;
  toolRegistry?: ToolRegistry;
}

/**
 * Production-Quality IntentRouter (Prompt 44).
 * Uses the FAST model slot to interpret intent, selects 1-2 specialists from SpecialistRegistry,
 * and determines a safe, focused tool budget (target 6-12 tools) validated against ToolRegistry.
 */
export class IntentRouter {
  private readonly gateway: ILlmGateway;
  private readonly specialists: SpecialistRegistry;
  private readonly tools: ToolRegistry;

  constructor(deps?: IntentRouterDependencies) {
    this.gateway = deps?.llmGateway ?? defaultLlmGateway;
    this.specialists = deps?.specialistRegistry ?? defaultSpecialistRegistry;
    this.tools = deps?.toolRegistry ?? defaultToolRegistry;
  }

  /**
   * Main routing pipeline: classifies intent and resolves focused tools.
   */
  public async route(
    input: IntentRouterInput,
    options?: IntentRouterOptions,
  ): Promise<IntentRouteResult> {
    const startTime = Date.now();
    const correlationId = options?.correlationId ?? crypto.randomUUID();
    const maxToolsBudget = options?.maxTools ?? 12;

    // 1. Validate router input structure
    const parseResult = IntentRouterInputSchema.safeParse(input);
    if (!parseResult.success) {
      const issues = parseResult.error.issues.map((i) => i.message).join(", ");
      return {
        status: "needs_clarification",
        clarificationQuestion: `Invalid or incomplete request: ${issues}. How can I help you with your university event?`,
        toolNames: [],
        toolDeclarations: [],
        needsClarification: true,
        diagnostics: this.createEmptyDiagnostics(correlationId, startTime),
      };
    }

    const { message, context } = input;

    // Quick sanity check on message content
    if (!message || message.trim().length === 0) {
      return {
        status: "needs_clarification",
        clarificationQuestion: "Please provide a request or question regarding your university events.",
        toolNames: [],
        toolDeclarations: [],
        needsClarification: true,
        diagnostics: this.createEmptyDiagnostics(correlationId, startTime),
      };
    }

    // 2. Build bounded classification prompt & message history
    const summaries = this.specialists.listSummaries();
    const systemPrompt = buildIntentRouterSystemPrompt(summaries);

    const messages: LlmMessage[] = [];

    // Include up to 10 recent messages for conversation continuity
    if (context.recentMessages && context.recentMessages.length > 0) {
      const recent = context.recentMessages.slice(-10);
      for (const m of recent) {
        messages.push({
          role: m.role,
          content: sanitizeModelHistoryContent(m.content, m.role === "user" ? "USER" : "AGENT"),
        });
      }
    }

    // Prepare active event context indicator if authorized
    let contextualUserMessage = message.trim();
    if (context.activeEventId) {
      contextualUserMessage = `[Active Event Context: ${context.activeEventId}]\n${contextualUserMessage}`;
    }

    messages.push({
      role: "user",
      content: contextualUserMessage,
    });

    const llmRequest: LlmRequest = {
      slot: "FAST",
      systemInstruction: systemPrompt,
      messages,
      responseSchema: IntentClassificationSchema,
      correlationId,
      temperature: 0.1, // Low temperature for deterministic classification
      maxTokens: 500,
      tenantContext: {
        universityId: context.activeUniversityId,
        actorMembershipId: context.activeMembershipId,
      },
    };

    // 3. Dispatch to FAST LLM model
    let classification: IntentClassification;
    let modelUsage: LlmUsage | undefined;
    let modelName = "unknown";

    try {
      const response = await this.gateway.generate(llmRequest, {
        signal: options?.signal,
        timeoutMs: options?.timeoutMs ?? 15_000,
        maxRetries: options?.maxRetries ?? 2,
      });

      modelName = response.modelName;
      modelUsage = response.usage;

      // Extract structured classification
      if (response.structuredData) {
        classification = response.structuredData as IntentClassification;
      } else {
        const parsed = JSON.parse(response.text);
        classification = IntentClassificationSchema.parse(parsed);
      }
    } catch (err: any) {
      const latencyMs = Date.now() - startTime;
      logger.warn(
        { err: err.message, correlationId, conversationId: input.conversationId },
        "FAST IntentRouter classification failed or timed out",
      );

      // Handle cancellation explicitly
      if (err.name === "LlmCancelledError" || options?.signal?.aborted) {
        throw err;
      }

      // Do not turn provider failures into planner fallbacks that spend another
      // model call. AgentRuntime persists and reports the typed provider failure.
      if (err instanceof LlmGatewayError) throw err;

      // Safe fallback on provider / schema failure: return unavailable
      return {
        status: "unavailable",
        errorCode: err.code || "ROUTER_CLASSIFICATION_FAILED",
        errorMessage: "Unable to classify request at this time. Please try again or rephrase.",
        toolNames: [],
        toolDeclarations: [],
        needsClarification: false,
        diagnostics: {
          correlationId,
          modelSlot: "FAST",
          modelName,
          latencyMs,
          selectedSpecialists: [],
          candidateToolCount: 0,
          filteredToolCount: 0,
          effectiveToolCount: 0,
        },
      };
    }

    // 4. Validate and handle Clarification requirement
    if (
      classification.needsClarification ||
      !classification.specialistIds ||
      classification.specialistIds.length === 0
    ) {
      const latencyMs = Date.now() - startTime;
      return {
        status: "needs_clarification",
        clarificationQuestion:
          classification.clarificationQuestion?.trim() ||
          "Could you please provide more details so I can connect you to the right event management service?",
        intent: classification.intent,
        toolNames: [],
        toolDeclarations: [],
        confidence: classification.confidence,
        needsClarification: true,
        modelUsage,
        diagnostics: {
          correlationId,
          modelSlot: "FAST",
          modelName,
          latencyMs,
          selectedSpecialists: [],
          candidateToolCount: 0,
          filteredToolCount: 0,
          effectiveToolCount: 0,
        },
      };
    }

    // 5. Sanitize and validate specialist IDs (Max 2, Canonical IDs only, Deduplicated)
    const rawIds = classification.specialistIds.filter((id) =>
      CANONICAL_SPECIALIST_IDS.includes(id as any),
    );
    const uniqueIds = Array.from(new Set(rawIds)).slice(0, 2) as SpecialistId[];

    const primarySpecialist = uniqueIds[0];
    if (!primarySpecialist) {
      const latencyMs = Date.now() - startTime;
      return {
        status: "needs_clarification",
        clarificationQuestion:
          "I could not determine the specific event module for your request. Could you clarify your objective?",
        intent: classification.intent,
        toolNames: [],
        toolDeclarations: [],
        needsClarification: true,
        modelUsage,
        diagnostics: {
          correlationId,
          modelSlot: "FAST",
          modelName,
          latencyMs,
          selectedSpecialists: [],
          candidateToolCount: 0,
          filteredToolCount: 0,
          effectiveToolCount: 0,
        },
      };
    }
    const secondarySpecialist = uniqueIds.length > 1 ? uniqueIds[1] : undefined;

    // 6. Resolve Candidate Tools from Selected Specialist Catalogs
    const candidateToolNames = new Set<string>();
    for (const specialistId of uniqueIds) {
      const config = this.specialists.get(specialistId);
      for (const tName of config.toolNames) {
        candidateToolNames.add(tName);
      }
    }

    const candidateCount = candidateToolNames.size;

    // 7. Filter Candidate Tools through authoritative ToolRegistry & Security Policy
    const principal = context.principal;
    const eligibleTools: ToolDefinition<any, any>[] = [];
    const excludedTools: string[] = [];

    for (const toolName of candidateToolNames) {
      const registered = this.tools.get(toolName);

      // A. Tool must exist in ToolRegistry (excludes unimplemented planned tools)
      if (!registered) {
        excludedTools.push(`${toolName} (not registered)`);
        continue;
      }

      // B. Human Governance Check (Rule D6): Do not expose human-only tools for autonomous AI execution
      if (registered.isHumanOnly) {
        excludedTools.push(`${toolName} (human only - Rule D6)`);
        continue;
      }

      // C. Safe Non-Mutating Permission Prefilter (if principal context available)
      if (principal && !principal.isSuperAdmin && registered.permissionCode) {
        // If not self-service and principal lacks the required permission code, prefilter out
        const hasPerm = principal.hasPermission(registered.permissionCode);
        if (!hasPerm && !registered.isSelfService) {
          excludedTools.push(`${toolName} (missing permission: ${registered.permissionCode})`);
          continue;
        }
      }

      eligibleTools.push(registered);
    }

    // 8. Tool Budget & Prioritization (Target 6-12 focused tools, max 12)
    const prioritizedTools = this.prioritizeTools(
      eligibleTools,
      primarySpecialist,
      classification.suggestedTools,
      maxToolsBudget,
    );

    const providerDeclarations: LlmToolDeclaration[] = prioritizedTools.map(
      toolDefinitionToLlmDeclaration,
    );

    const latencyMs = Date.now() - startTime;

    const diagnostics: RouteDiagnostics = {
      correlationId,
      modelSlot: "FAST",
      modelName,
      latencyMs,
      selectedSpecialists: uniqueIds,
      candidateToolCount: candidateCount,
      filteredToolCount: eligibleTools.length,
      effectiveToolCount: prioritizedTools.length,
      excludedTools: excludedTools.length > 0 ? excludedTools : undefined,
    };

    return {
      status: "routed",
      primarySpecialist,
      secondarySpecialist,
      intent: classification.intent,
      toolNames: prioritizedTools.map((t) => t.name),
      toolDeclarations: providerDeclarations,
      confidence: classification.confidence,
      needsClarification: false,
      modelUsage,
      diagnostics,
    };
  }

  /**
   * Prioritizes tools when the candidate set exceeds the max budget (default 12):
   * 1. Preserves model-suggested tools that match the candidate pool.
   * 2. Preserves Read-Before-Write prerequisite tools (T0 read tools).
   * 3. Prioritizes primary specialist tools over secondary.
   * 4. Caps at maxTools without adding unrelated capabilities.
   */
  private prioritizeTools(
    tools: ToolDefinition<any, any>[],
    primarySpecialist: SpecialistId,
    suggestedToolNames: string[] | undefined,
    maxBudget: number,
  ): ToolDefinition<any, any>[] {
    if (tools.length <= maxBudget) {
      return tools;
    }

    const suggestedSet = new Set(suggestedToolNames || []);
    const primaryCatalog = new Set(this.specialists.get(primarySpecialist).toolNames);

    const scored = tools.map((tool) => {
      let score = 0;

      // Bonus 1: Suggested by model classification
      if (suggestedSet.has(tool.name)) {
        score += 100;
      }

      // Bonus 2: Belongs to primary specialist
      if (primaryCatalog.has(tool.name)) {
        score += 50;
      }

      // Bonus 3: Read-before-write prerequisite (T0 reads like get_*, search_*, check_*)
      if (tool.riskTier === RiskTier.T0) {
        score += 30;
      } else if (tool.riskTier === RiskTier.T1) {
        score += 20;
      }

      return { tool, score };
    });

    // Stable sort by score descending, then by name ascending
    scored.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.tool.name.localeCompare(b.tool.name);
    });

    return scored.slice(0, maxBudget).map((s) => s.tool);
  }

  private createEmptyDiagnostics(correlationId: string, startTime: number): RouteDiagnostics {
    return {
      correlationId,
      modelSlot: "FAST",
      modelName: "none",
      latencyMs: Date.now() - startTime,
      selectedSpecialists: [],
      candidateToolCount: 0,
      filteredToolCount: 0,
      effectiveToolCount: 0,
    };
  }
}

// Global default singleton instance
export const intentRouter = new IntentRouter();

// Re-export types and schemas
export * from "./intent-router.types";
export * from "./intent-router.schemas";
export * from "./intent-router.prompt";
