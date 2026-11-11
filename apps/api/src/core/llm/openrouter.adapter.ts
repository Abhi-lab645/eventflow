import type { ILlmProviderAdapter, ProviderGenerateOptions } from "./provider.interface";
import type {
  LlmRequest,
  LlmResponse,
  LlmToolCall,
  ProviderId,
} from "./types";
import {
  LlmConfigurationError,
  LlmAuthenticationError,
  LlmRateLimitError,
  LlmProviderUnavailableError,
  LlmTimeoutError,
  LlmCancelledError,
  LlmInvalidResponseError,
  LlmGatewayError,
} from "./errors";
import { validateModelCapabilities } from "./model-config";
import { normalizeLlmUsage } from "./usage";

export interface OpenRouterAdapterOptions {
  apiKey?: string;
  baseUrl?: string;
}

export class OpenRouterAdapter implements ILlmProviderAdapter {
  public readonly providerId: ProviderId = "openrouter";
  private readonly apiKey?: string;
  private readonly baseUrl: string;

  constructor(options?: OpenRouterAdapterOptions) {
    this.apiKey = options?.apiKey !== undefined ? options.apiKey : process.env.OPENROUTER_API_KEY;
    this.baseUrl = options?.baseUrl || "https://openrouter.ai/api/v1";
  }

  checkCapabilities(modelName: string, request: LlmRequest): void {
    validateModelCapabilities(this.providerId, modelName, request);
  }

  async generate(
    request: LlmRequest,
    modelName: string,
    options?: ProviderGenerateOptions,
  ): Promise<LlmResponse> {
    const startTime = Date.now();
    const correlationId = request.correlationId;

    if (!this.apiKey || !this.apiKey.trim()) {
      throw new LlmConfigurationError(
        "OPENROUTER_API_KEY is not configured on the server.",
        this.providerId,
        request.slot,
        correlationId,
      );
    }

    this.checkCapabilities(modelName, request);

    // 1. Build OpenRouter payload
    const payload = this.buildOpenRouterPayload(request, modelName);

    // 2. Setup timeout and cancellation
    const timeoutMs = options?.timeoutMs ?? 30_000;
    const timeoutController = new AbortController();
    const timer = setTimeout(() => {
      timeoutController.abort(new Error("Timeout"));
    }, timeoutMs);

    const abortHandler = () => {
      timeoutController.abort(new Error("Cancelled"));
    };

    if (options?.signal) {
      if (options.signal.aborted) {
        clearTimeout(timer);
        throw new LlmCancelledError(
          "Request was cancelled before dispatching to OpenRouter.",
          this.providerId,
          request.slot,
          correlationId,
        );
      }
      options.signal.addEventListener("abort", abortHandler, { once: true });
    }

    const fetchFn = options?.fetchFn || fetch;
    const url = `${this.baseUrl}/chat/completions`;

    let response: Response;
    try {
      response = await fetchFn(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          "HTTP-Referer": "https://eventflow.app",
          "X-Title": "EventFlow University Platform",
        },
        body: JSON.stringify(payload),
        signal: timeoutController.signal,
      });
    } catch (err: any) {
      clearTimeout(timer);
      if (options?.signal?.aborted) {
        throw new LlmCancelledError(
          "OpenRouter request cancelled by caller.",
          this.providerId,
          request.slot,
          correlationId,
        );
      }
      if (err?.name === "AbortError" || timeoutController.signal.aborted) {
        throw new LlmTimeoutError(
          `OpenRouter request timed out after ${timeoutMs}ms.`,
          this.providerId,
          request.slot,
          1,
          correlationId,
        );
      }
      throw new LlmGatewayError(
        `Network error communicating with OpenRouter: ${err.message || String(err)}`,
        {
          code: "PROVIDER_UNAVAILABLE",
          provider: this.providerId,
          modelSlot: request.slot,
          isRetryable: true,
          correlationId,
          cause: err,
        },
      );
    } finally {
      clearTimeout(timer);
      if (options?.signal) {
        options.signal.removeEventListener("abort", abortHandler);
      }
    }

    // 3. Handle non-2xx HTTP responses
    if (!response.ok) {
      await this.handleOpenRouterHttpError(response, request, correlationId);
    }

    // 4. Parse response JSON
    let body: any;
    try {
      body = await response.json();
    } catch (err: any) {
      throw new LlmInvalidResponseError(
        `Failed to parse OpenRouter response JSON: ${err.message}`,
        this.providerId,
        request.slot,
        correlationId,
      );
    }

    const latencyMs = Date.now() - startTime;
    return this.parseOpenRouterResponse(body, modelName, request, latencyMs);
  }

  // =============================================================
  // PAYLOAD BUILDER
  // =============================================================

  private buildOpenRouterPayload(
    request: LlmRequest,
    modelName: string,
  ): Record<string, unknown> {
    const messages: any[] = [];

    if (request.systemInstruction?.trim()) {
      messages.push({
        role: "system",
        content: request.systemInstruction.trim(),
      });
    }

    for (const msg of request.messages) {
      if (msg.role === "system") {
        messages.push({ role: "system", content: msg.content });
      } else if (msg.role === "user") {
        messages.push({ role: "user", content: msg.content });
      } else if (msg.role === "assistant") {
        messages.push({
          role: "assistant",
          content: msg.content,
          ...(msg.toolCalls?.length ? {
            tool_calls: msg.toolCalls.map((call) => ({
              id: call.id,
              type: "function",
              function: { name: call.name, arguments: JSON.stringify(call.arguments) },
            })),
          } : {}),
        });
      } else if (msg.role === "tool") {
        messages.push({
          role: "tool",
          tool_call_id: msg.toolCallId || "call_unknown",
          content: msg.content,
        });
      }
    }

    const payload: Record<string, unknown> = {
      model: modelName,
      messages,
    };

    if (request.tools && request.tools.length > 0) {
      payload.tools = request.tools.map((tool) => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
        },
      }));
    }

    if (typeof request.temperature === "number") {
      payload.temperature = request.temperature;
    }

    if (typeof request.maxTokens === "number") {
      payload.max_tokens = request.maxTokens;
    }

    if (request.responseSchema) {
      payload.response_format = { type: "json_object" };
    }

    return payload;
  }

  // =============================================================
  // RESPONSE PARSER
  // =============================================================

  private parseOpenRouterResponse(
    body: any,
    modelName: string,
    request: LlmRequest,
    latencyMs: number,
  ): LlmResponse {
    const choice = body?.choices?.[0];
    const message = choice?.message;
    const finishReason = choice?.finish_reason || "unknown";

    const text = typeof message?.content === "string" ? message.content : "";
    const toolCalls: LlmToolCall[] = [];

    if (Array.isArray(message?.tool_calls)) {
      for (const tc of message.tool_calls) {
        if (tc?.type === "function" && tc.function?.name) {
          let parsedArgs: Record<string, unknown> = {};
          if (typeof tc.function.arguments === "string") {
            try {
              parsedArgs = JSON.parse(tc.function.arguments);
            } catch (err: any) {
              throw new LlmInvalidResponseError(
                `OpenRouter returned malformed JSON arguments for tool '${tc.function.name}': ${err.message}`,
                this.providerId,
                request.slot,
                request.correlationId,
              );
            }
          } else if (typeof tc.function.arguments === "object" && tc.function.arguments !== null) {
            parsedArgs = tc.function.arguments;
          }

          toolCalls.push({
            id: tc.id || `call_${Math.random().toString(36).substring(2, 10)}`,
            name: tc.function.name,
            arguments: parsedArgs,
          });
        }
      }
    }

    // Usage normalization
    const rawUsage = body?.usage;
    const reasoningTokens =
      rawUsage?.completion_tokens_details?.reasoning_tokens ?? null;

    const usage = normalizeLlmUsage(
      rawUsage
        ? {
            promptTokens: rawUsage.prompt_tokens,
            completionTokens: rawUsage.completion_tokens,
            totalTokens: rawUsage.total_tokens,
            reasoningTokens,
          }
        : null,
      modelName,
    );

    // Structured data validation
    let structuredData: unknown;
    if (request.responseSchema && text.trim()) {
      try {
        const parsedJson = JSON.parse(text);
        structuredData = request.responseSchema.parse(parsedJson);
      } catch (err: any) {
        throw new LlmInvalidResponseError(
          `Generated content failed schema validation: ${err.message}`,
          this.providerId,
          request.slot,
          request.correlationId,
        );
      }
    }

    return {
      provider: this.providerId,
      modelName,
      modelSlot: request.slot,
      text,
      toolCalls,
      finishReason,
      usage,
      structuredData,
      attempts: 1,
      latencyMs,
    };
  }

  // =============================================================
  // HTTP ERROR HANDLER
  // =============================================================

  private async handleOpenRouterHttpError(
    response: Response,
    request: LlmRequest,
    correlationId?: string,
  ): Promise<never> {
    let errBody: any;
    try {
      errBody = await response.json();
    } catch {
      errBody = null;
    }

    const errorMsg =
      errBody?.error?.message ||
      `OpenRouter API responded with HTTP status ${response.status} ${response.statusText}`;

    if (response.status === 401 || response.status === 403) {
      throw new LlmAuthenticationError(
        `OpenRouter authentication failed: ${errorMsg}`,
        this.providerId,
        request.slot,
        response.status,
        correlationId,
      );
    }

    if (response.status === 429) {
      const retryHeader = response.headers.get("Retry-After");
      const retrySeconds = retryHeader ? parseInt(retryHeader, 10) : undefined;
      throw new LlmRateLimitError(
        `OpenRouter rate limit exceeded: ${errorMsg}`,
        this.providerId,
        request.slot,
        retrySeconds,
        correlationId,
      );
    }

    if (response.status >= 500) {
      throw new LlmProviderUnavailableError(
        `OpenRouter service error: ${errorMsg}`,
        this.providerId,
        request.slot,
        response.status,
        correlationId,
      );
    }

    throw new LlmGatewayError(errorMsg, {
      code: "PROVIDER_ERROR",
      provider: this.providerId,
      modelSlot: request.slot,
      isRetryable: false,
      statusCode: response.status,
      correlationId,
    });
  }
}
