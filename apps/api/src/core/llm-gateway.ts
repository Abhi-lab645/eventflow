import pino from "pino";
import { TenantQuotaService, TenantQuotaExceededError } from "./quota.service";
import type { ToolRegistry } from "./tool-registry";
import {
  type ModelSlot,
  type ProviderId,
  type LlmRequest,
  type LlmResponse,
  type LlmGenerationOptions,
  LlmRequestSchema,
} from "./llm/types";
import {
  LlmGatewayError,
  LlmConfigurationError,
  LlmQuotaExceededError,
  LlmTimeoutError,
} from "./llm/errors";
import {
  loadLlmGatewayConfig,
  resolveModelName,
  type LlmGatewayConfig,
} from "./llm/model-config";
import type { ILlmProviderAdapter } from "./llm/provider.interface";
import { GeminiAdapter } from "./llm/gemini.adapter";
import { OpenRouterAdapter } from "./llm/openrouter.adapter";
import { OllamaAdapter } from "./llm/ollama.adapter";
import { MockLlmGateway } from "./mock-llm-gateway";
import { validateProposedToolCall } from "./llm/tool-schema";
import { aggregateAttemptUsage } from "./llm/usage";
import { executeWithRetry } from "./llm/retry";

const logger = pino({
  name: "llm-gateway",
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "silent" : "info"),
});

// =============================================================
// LLM GATEWAY INTERFACE
// =============================================================

export interface ILlmGateway {
  /**
   * Main entrypoint for model generation with normalized provider responses.
   */
  generate(
    request: LlmRequest,
    options?: LlmGenerationOptions,
  ): Promise<LlmResponse>;

  /**
   * Resolves the configured model name for a slot.
   */
  getModelName(slot: ModelSlot): string;

  /**
   * Returns the active provider ID.
   */
  getProviderId(): ProviderId;
}

export interface LlmGatewayOptions {
  config?: Partial<LlmGatewayConfig>;
  adapter?: ILlmProviderAdapter;
  toolRegistry?: ToolRegistry;
  fetchFn?: typeof fetch;
}

// =============================================================
// LLM GATEWAY IMPLEMENTATION
// =============================================================

export class LlmGateway implements ILlmGateway {
  private readonly config: LlmGatewayConfig;
  private readonly adapter: ILlmProviderAdapter;
  private readonly toolRegistry?: ToolRegistry;
  private readonly fetchFn?: typeof fetch;

  constructor(options?: LlmGatewayOptions) {
    this.config = loadLlmGatewayConfig(options?.config);
    this.toolRegistry = options?.toolRegistry;
    this.fetchFn = options?.fetchFn;

    if (options?.adapter) {
      this.adapter = options.adapter;
    } else if (this.config.provider === "mock") {
      // Production Safety Gate (Section 5)
      if (process.env.NODE_ENV === "production" && !process.env.ALLOW_MOCK_LLM_IN_PRODUCTION) {
        throw new LlmConfigurationError(
          "Mock LLM provider is disabled in production.",
          "mock",
          "FAST",
        );
      }
      this.adapter = new MockLlmGateway({
        toolRegistry: this.toolRegistry,
      });
    } else if (this.config.provider === "ollama") {
      this.adapter = new OllamaAdapter({ config: this.config, fetchFn: this.fetchFn });
    } else if (this.config.provider === "openrouter") {
      this.adapter = new OpenRouterAdapter({
        apiKey: this.config.openrouterApiKey,
      });
    } else {
      this.adapter = new GeminiAdapter({
        apiKey: this.config.geminiApiKey,
      });
    }
  }

  public getProviderId(): ProviderId {
    return this.adapter.providerId;
  }

  public getModelName(slot: ModelSlot): string {
    return resolveModelName(slot, this.config);
  }

  /**
   * Dispatches an LLM request through the configured provider with full resilience,
   * quota enforcement, tool validation, and token accounting.
   */
  public async generate(
    rawRequest: LlmRequest,
    options?: LlmGenerationOptions,
  ): Promise<LlmResponse> {
    const startTime = Date.now();

    // 1. Validate request structure
    const validation = LlmRequestSchema.safeParse(rawRequest);
    if (!validation.success) {
      const errMsgs = validation.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
      throw new LlmConfigurationError(
        `Invalid LLM request parameters: ${errMsgs}`,
        this.getProviderId(),
        rawRequest.slot,
        rawRequest.correlationId,
      );
    }
    const request = rawRequest;

    const modelName = this.getModelName(request.slot);
    const correlationId = request.correlationId;
    const universityId = request.tenantContext?.universityId;

    logger.debug(
      {
        provider: this.getProviderId(),
        slot: request.slot,
        modelName,
        correlationId,
        universityId,
        messageCount: request.messages.length,
        toolCount: request.tools?.length ?? 0,
      },
      "Initiating LLM generation request",
    );

    // 2. Enforce Tenant Token Quota (pre-flight check)
    if (universityId) {
      try {
        await TenantQuotaService.checkQuota({
          universityId,
          estimatedTokens: request.maxTokens ?? 2000,
        });
      } catch (err) {
        if (err instanceof TenantQuotaExceededError) {
          throw new LlmQuotaExceededError(
            err.message,
            universityId,
            this.getProviderId(),
            request.slot,
            correlationId,
          );
        }
        throw err;
      }
    }

    // 3. Execute with bounded retries and exponential backoff
    const maxRetries = options?.maxRetries ?? this.config.maxRetries;
    const timeoutMs = options?.timeoutMs ?? this.config.timeoutMs;
    const deadlineAt = Date.now() + timeoutMs;
    const fetchFn = options?.fetchFn || this.fetchFn;

    const retryResult = await executeWithRetry(
      async (_attempt) => {
        const remainingMs = deadlineAt - Date.now();
        if (remainingMs <= 0) {
          throw new LlmTimeoutError("LLM request exceeded its active deadline.", this.getProviderId(), request.slot, _attempt, correlationId);
        }
        return this.adapter.generate(request, modelName, {
          signal: options?.signal,
          timeoutMs: remainingMs,
          fetchFn,
        });
      },
      {
        maxRetries,
        provider: this.getProviderId(),
        modelSlot: request.slot,
        signal: options?.signal,
        correlationId,
        deadlineAt,
        onRetry: (attempt, delayMs, err) => {
          logger.warn(
            {
              attempt,
              delayMs,
              provider: this.getProviderId(),
              modelName,
              err: err instanceof Error ? err.message : String(err),
            },
            "Transient LLM failure encountered. Backing off before retry.",
          );
        },
      },
    );

    const rawResponse = retryResult.result;
    const totalAttempts = retryResult.attempts;
    const totalLatencyMs = Date.now() - startTime;

    // 4. Validate model proposed tool calls against declared tools & schemas
    const validatedToolCalls = rawResponse.toolCalls.map((proposal) => {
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
        this.getProviderId(),
        request.slot,
        correlationId,
        zodSchemas,
      );
    });

    // 5. Aggregate token accounting across attempts
    const aggregatedUsage = aggregateAttemptUsage([rawResponse.usage], modelName);

    // 6. Record usage against TenantQuotaService (post-flight settlement)
    if (universityId) {
      try {
        await TenantQuotaService.recordUsage({
          universityId,
          agentRunId: request.tenantContext?.agentRunId,
          modelName,
          promptTokens: aggregatedUsage.promptTokens ?? 0,
          completionTokens: aggregatedUsage.completionTokens ?? 0,
          totalTokens: aggregatedUsage.totalTokens ?? 0,
          spendPaise: aggregatedUsage.estimatedSpendPaise ?? undefined,
        });
      } catch (quotaErr) {
        logger.error(
          { quotaErr, universityId, correlationId },
          "Failed to record token usage in TenantQuotaService after successful LLM response",
        );
      }
    }

    const finalResponse: LlmResponse = {
      ...rawResponse,
      toolCalls: validatedToolCalls,
      usage: aggregatedUsage,
      attempts: totalAttempts,
      latencyMs: totalLatencyMs,
    };

    logger.info(
      {
        provider: this.getProviderId(),
        modelName,
        slot: request.slot,
        correlationId,
        attempts: totalAttempts,
        latencyMs: totalLatencyMs,
        totalTokens: aggregatedUsage.totalTokens,
        toolCallCount: validatedToolCalls.length,
        metrics: rawResponse.metrics,
      },
      "LLM generation completed successfully",
    );

    return finalResponse;
  }
}

// Export default singleton instance
export const llmGateway = new LlmGateway();

/**
 * Factory function to construct an ILlmGateway instance with explicit options.
 */
export function createLlmGateway(options?: LlmGatewayOptions): ILlmGateway {
  return new LlmGateway(options);
}

// Re-export sub-module symbols for convenience
export * from "./mock-llm-gateway";
export * from "./llm/types";
export * from "./llm/errors";
export * from "./llm/provider.interface";
export * from "./llm/gemini.adapter";
export * from "./llm/openrouter.adapter";
export * from "./llm/ollama.adapter";
export * from "./llm/model-config";
export * from "./llm/tool-schema";
export * from "./llm/usage";
export * from "./llm/retry";
