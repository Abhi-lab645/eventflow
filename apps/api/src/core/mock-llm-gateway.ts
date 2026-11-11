import pino from "pino";
import type { ToolRegistry } from "./tool-registry";
import type { ILlmGateway } from "./llm-gateway";
import type { ILlmProviderAdapter, ProviderGenerateOptions } from "./llm/provider.interface";
import type {
  LlmRequest,
  LlmResponse,
  LlmGenerationOptions,
  ModelSlot,
  ProviderId,
  LlmToolCall,
} from "./llm/types";
import {
  LlmCancelledError,
  LlmMockMismatchError,
} from "./llm/errors";
import { normalizeLlmUsage } from "./llm/usage";
import { validateProposedToolCall } from "./llm/tool-schema";

const logger = pino({
  name: "mock-llm-gateway",
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
});

// =============================================================
// MOCK SCRIPTED TURN CONTRACTS
// =============================================================

export interface MockScriptedTurn {
  id?: string;
  expectedSlot?: ModelSlot;
  expectedUserMessage?: string | RegExp;
  expectedAllowedTools?: string[];
  delayMs?: number;
  response?: Partial<LlmResponse>;
  error?: Error;
}

export interface MockLlmGatewayOptions {
  providerId?: ProviderId;
  fastModel?: string;
  reasoningModel?: string;
  strictMatching?: boolean;
  turns?: MockScriptedTurn[];
  scenarioId?: string;
  toolRegistry?: ToolRegistry;
  onTurnComplete?: (
    turn: MockScriptedTurn,
    request: LlmRequest,
    response: LlmResponse,
  ) => void;
}

// =============================================================
// MOCK LLM GATEWAY CLASS
// =============================================================

/**
 * Deterministic Mock LLM Gateway.
 * Replaces live model providers (Gemini / OpenRouter) for unit, integration, and CI tests
 * while strictly preserving authorization, policy, tool schema, and quota enforcement.
 */
export class MockLlmGateway implements ILlmGateway, ILlmProviderAdapter {
  public readonly providerId: ProviderId;
  private readonly fastModel: string;
  private readonly reasoningModel: string;
  private readonly strictMatching: boolean;
  private readonly scenarioId?: string;
  private readonly toolRegistry?: ToolRegistry;
  private readonly onTurnComplete?: (
    turn: MockScriptedTurn,
    request: LlmRequest,
    response: LlmResponse,
  ) => void;

  private turnQueue: MockScriptedTurn[] = [];
  private history: LlmRequest[] = [];
  private totalCalls = 0;

  constructor(options?: MockLlmGatewayOptions) {
    this.providerId = options?.providerId ?? "mock";
    this.fastModel = options?.fastModel ?? "mock-fast-v1";
    this.reasoningModel = options?.reasoningModel ?? "mock-reasoning-v1";
    this.strictMatching = options?.strictMatching ?? true;
    this.scenarioId = options?.scenarioId;
    this.toolRegistry = options?.toolRegistry;
    this.onTurnComplete = options?.onTurnComplete;

    if (options?.turns) {
      this.turnQueue = [...options.turns];
    }
  }

  // =============================================================
  // INTERFACE METHODS
  // =============================================================

  public getProviderId(): ProviderId {
    return this.providerId;
  }

  public getModelName(slot: ModelSlot): string {
    return slot === "FAST" ? this.fastModel : this.reasoningModel;
  }

  public checkCapabilities(_modelName: string, _request: LlmRequest): void {
    // Mock gateway supports all declared standard capabilities
  }

  /**
   * Generates a deterministic mock response matching the scripted turn queue.
   * Satisfies both ILlmGateway and ILlmProviderAdapter interfaces.
   */
  public async generate(
    request: LlmRequest,
    modelNameOrOptions?: string | LlmGenerationOptions | ProviderGenerateOptions,
    maybeOptions?: LlmGenerationOptions | ProviderGenerateOptions,
  ): Promise<LlmResponse> {
    const startTime = Date.now();
    this.totalCalls++;
    this.history.push(request);

    const correlationId = request.correlationId;
    const modelName =
      typeof modelNameOrOptions === "string"
        ? modelNameOrOptions
        : this.getModelName(request.slot);
    const options =
      typeof modelNameOrOptions === "string"
        ? maybeOptions
        : modelNameOrOptions;

    // 1. Check for immediate caller cancellation
    if (options?.signal?.aborted) {
      throw new LlmCancelledError(
        "Mock LLM request was cancelled by caller before processing.",
        this.providerId,
        request.slot,
        correlationId,
      );
    }

    // 2. Resolve next scripted turn from queue
    let turn: MockScriptedTurn | undefined;

    if (this.turnQueue.length > 0) {
      turn = this.turnQueue.shift()!;
    } else if (this.strictMatching && this.history.length > 1) {
      // If turns were configured but are now exhausted in strict mode
      throw new LlmMockMismatchError(
        `Mock fixture queue exhausted for scenario '${this.scenarioId || "default"}'. Unexpected request #${this.totalCalls}.`,
        {
          scenarioId: this.scenarioId,
          turnId: this.totalCalls,
          category: "EXHAUSTED",
          received: { slot: request.slot, messageCount: request.messages.length },
        },
        request.slot,
        correlationId,
      );
    }

    // 3. Perform strict request matching if turn was specified
    if (turn) {
      this.validateTurnExpectations(turn, request, correlationId);

      // Handle artificial test delay and cancellation
      if (turn.delayMs && turn.delayMs > 0) {
        await this.simulateDelay(turn.delayMs, options?.signal, request.slot, correlationId);
      }

      // Handle scripted failure injection
      if (turn.error) {
        throw turn.error;
      }
    }

    // 4. Extract last user message for generic fallback
    const lastUserMsg = [...request.messages].reverse().find((m) => m.role === "user")?.content || "";

    // 5. Build normalized response
    const scriptedRes = turn?.response;
    const responseText =
      scriptedRes?.text !== undefined
        ? scriptedRes.text
        : `[Mock AI Assistant - ${request.slot}] Response for: ${lastUserMsg}`;

    const rawToolCalls: LlmToolCall[] = scriptedRes?.toolCalls ? [...scriptedRes.toolCalls] : [];

    // 6. Validate proposed tool calls against request.tools and Zod schemas
    const validatedToolCalls = rawToolCalls.map((proposal) => {
      let zodSchemas: Map<string, any> | undefined;
      if (this.toolRegistry) {
        zodSchemas = new Map();
        const registered = this.toolRegistry.get(proposal.name);
        if (registered) {
          zodSchemas.set(proposal.name, registered.zodInputSchema);
        }
      }

      return validateProposedToolCall(
        proposal,
        request.tools,
        this.providerId,
        request.slot,
        correlationId,
        zodSchemas,
      );
    });

    const finishReason =
      scriptedRes?.finishReason ||
      (validatedToolCalls.length > 0 ? "tool_calls" : "stop");

    // 7. Normalize simulated usage
    const usage = normalizeLlmUsage(
      scriptedRes?.usage
        ? {
            promptTokens: scriptedRes.usage.promptTokens,
            completionTokens: scriptedRes.usage.completionTokens,
            totalTokens: scriptedRes.usage.totalTokens,
            reasoningTokens: scriptedRes.usage.reasoningTokens,
            cachedTokens: scriptedRes.usage.cachedTokens,
          }
        : {
            promptTokens: 100,
            completionTokens: 25,
            totalTokens: 125,
          },
      modelName,
    );

    const latencyMs = Date.now() - startTime;

    let structuredData = scriptedRes?.structuredData;
    if (structuredData === undefined && request.responseSchema && responseText.trim()) {
      try {
        const parsedJson = JSON.parse(responseText);
        structuredData = request.responseSchema.parse(parsedJson);
      } catch {
        // If parsing fails, leave undefined; caller can handle or check text
      }
    }

    const normalizedResponse: LlmResponse = {
      provider: this.providerId,
      modelName,
      modelSlot: request.slot,
      text: responseText,
      toolCalls: validatedToolCalls,
      finishReason,
      usage,
      publicSummary: scriptedRes?.publicSummary,
      structuredData,
      attempts: 1,
      latencyMs,
    };

    if (turn && this.onTurnComplete) {
      this.onTurnComplete(turn, request, normalizedResponse);
    }

    logger.debug(
      {
        provider: this.providerId,
        slot: request.slot,
        scenarioId: this.scenarioId,
        turnId: turn?.id,
        callNumber: this.totalCalls,
      },
      "Mock LLM generation resolved",
    );

    return normalizedResponse;
  }

  // =============================================================
  // STRICT REQUEST MATCHING
  // =============================================================

  private validateTurnExpectations(
    turn: MockScriptedTurn,
    request: LlmRequest,
    correlationId?: string,
  ): void {
    if (!this.strictMatching) return;

    // A. Verify expected model slot
    if (turn.expectedSlot && request.slot !== turn.expectedSlot) {
      throw new LlmMockMismatchError(
        `Fixture mismatch on turn '${turn.id || this.totalCalls}': expected model slot '${turn.expectedSlot}' but received '${request.slot}'.`,
        {
          scenarioId: this.scenarioId,
          turnId: turn.id || this.totalCalls,
          category: "SLOT",
          expected: turn.expectedSlot,
          received: request.slot,
        },
        request.slot,
        correlationId,
      );
    }

    // B. Verify expected user message content
    if (turn.expectedUserMessage !== undefined) {
      const userMessage = [...request.messages].reverse().find((m) => m.role === "user")?.content || "";
      let matches = false;

      if (typeof turn.expectedUserMessage === "string") {
        matches = userMessage.toLowerCase().includes(turn.expectedUserMessage.toLowerCase());
      } else if (turn.expectedUserMessage instanceof RegExp) {
        matches = turn.expectedUserMessage.test(userMessage);
      }

      if (!matches) {
        throw new LlmMockMismatchError(
          `Fixture mismatch on turn '${turn.id || this.totalCalls}': user message did not match expected pattern.`,
          {
            scenarioId: this.scenarioId,
            turnId: turn.id || this.totalCalls,
            category: "MESSAGE",
            expected: String(turn.expectedUserMessage),
            received: userMessage,
          },
          request.slot,
          correlationId,
        );
      }
    }

    // C. Verify expected allowed tools
    if (turn.expectedAllowedTools) {
      const declaredTools = (request.tools || []).map((t) => t.name).sort();
      const expectedTools = [...turn.expectedAllowedTools].sort();

      const missing = expectedTools.filter((t) => !declaredTools.includes(t));
      if (missing.length > 0) {
        throw new LlmMockMismatchError(
          `Fixture mismatch on turn '${turn.id || this.totalCalls}': missing expected declared tools [${missing.join(", ")}].`,
          {
            scenarioId: this.scenarioId,
            turnId: turn.id || this.totalCalls,
            category: "TOOLS",
            expected: expectedTools,
            received: declaredTools,
          },
          request.slot,
          correlationId,
        );
      }
    }
  }

  // =============================================================
  // CANCELLABLE DELAY SIMULATION
  // =============================================================

  private async simulateDelay(
    ms: number,
    signal?: AbortSignal,
    slot: ModelSlot = "FAST",
    correlationId?: string,
  ): Promise<void> {
    if (signal?.aborted) {
      throw new LlmCancelledError(
        "Request cancelled before delay completed.",
        this.providerId,
        slot,
        correlationId,
      );
    }

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (signal) {
          signal.removeEventListener("abort", onAbort);
        }
        resolve();
      }, ms);

      const onAbort = () => {
        clearTimeout(timer);
        reject(
          new LlmCancelledError(
            "Request cancelled during simulated delay.",
            this.providerId,
            slot,
            correlationId,
          ),
        );
      };

      if (signal) {
        signal.addEventListener("abort", onAbort, { once: true });
      }
    });
  }

  // =============================================================
  // TEST HARNESS & INSPECTION UTILITIES
  // =============================================================

  public setTurns(turns: MockScriptedTurn[]): void {
    this.turnQueue = [...turns];
  }

  public getRemainingTurns(): MockScriptedTurn[] {
    return [...this.turnQueue];
  }

  public getCallCount(): number {
    return this.totalCalls;
  }

  public getHistory(): LlmRequest[] {
    return [...this.history];
  }

  public reset(): void {
    this.turnQueue = [];
    this.history = [];
    this.totalCalls = 0;
  }

  /**
   * Asserts that all expected scripted turns have been consumed.
   * Throws an error if any scripted responses remain unused.
   */
  public assertAllTurnsConsumed(): void {
    if (this.turnQueue.length > 0) {
      const remainingIds = this.turnQueue.map((t, idx) => t.id || `#${idx + 1}`).join(", ");
      throw new Error(
        `Assertion failed: ${this.turnQueue.length} scripted turn(s) were not consumed by the test: [${remainingIds}].`,
      );
    }
  }
}
