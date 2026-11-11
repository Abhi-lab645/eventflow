import crypto from "node:crypto";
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
  LlmModelUnsupportedError,
} from "./errors";
import { validateModelCapabilities } from "./model-config";
import { normalizeLlmUsage } from "./usage";

export interface GeminiAdapterOptions {
  apiKey?: string;
  baseUrl?: string;
}

export class GeminiAdapter implements ILlmProviderAdapter {
  public readonly providerId: ProviderId = "gemini";
  private readonly apiKey?: string;
  private readonly baseUrl: string;

  constructor(options?: GeminiAdapterOptions) {
    this.apiKey = options?.apiKey !== undefined ? options.apiKey : process.env.GEMINI_API_KEY;
    this.baseUrl =
      options?.baseUrl || "https://generativelanguage.googleapis.com/v1beta";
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
        "GEMINI_API_KEY is not configured on the server.",
        this.providerId,
        request.slot,
        correlationId,
      );
    }

    this.checkCapabilities(modelName, request);

    // 1. Build Gemini payload
    const geminiPayload = this.buildGeminiPayload(request, modelName);

    // 2. Setup timeout and cancellation signal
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
          "Request was cancelled before dispatching to Gemini.",
          this.providerId,
          request.slot,
          correlationId,
        );
      }
      options.signal.addEventListener("abort", abortHandler, { once: true });
    }

    const fetchFn = options?.fetchFn || fetch;
    const url = `${this.baseUrl}/models/${encodeURIComponent(modelName)}:generateContent?key=${this.apiKey}`;

    let response: Response;
    try {
      response = await fetchFn(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Client": "eventflow-llm-gateway/1.0",
        },
        body: JSON.stringify(geminiPayload),
        signal: timeoutController.signal,
      });
    } catch (err: any) {
      clearTimeout(timer);
      if (options?.signal?.aborted) {
        throw new LlmCancelledError(
          "Gemini request cancelled by caller.",
          this.providerId,
          request.slot,
          correlationId,
        );
      }
      if (err?.name === "AbortError" || timeoutController.signal.aborted) {
        throw new LlmTimeoutError(
          `Gemini request timed out after ${timeoutMs}ms.`,
          this.providerId,
          request.slot,
          1,
          correlationId,
        );
      }
      throw new LlmGatewayError(
        `Network error communicating with Gemini: ${err.message || String(err)}`,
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
      await this.handleGeminiHttpError(response, request, correlationId);
    }

    // 4. Parse response JSON
    let body: any;
    try {
      body = await response.json();
    } catch (err: any) {
      throw new LlmInvalidResponseError(
        `Failed to parse Gemini response JSON: ${err.message}`,
        this.providerId,
        request.slot,
        correlationId,
      );
    }

    const latencyMs = Date.now() - startTime;
    return this.parseGeminiResponse(body, modelName, request, latencyMs);
  }

  // =============================================================
  // PAYLOAD BUILDER
  // =============================================================

  private buildGeminiPayload(request: LlmRequest, modelName: string): Record<string, unknown> {
    const contents: any[] = [];
    let systemInstructionText = request.systemInstruction || "";

    for (const msg of request.messages) {
      if (msg.role === "system") {
        systemInstructionText += (systemInstructionText ? "\n\n" : "") + msg.content;
      } else if (msg.role === "user") {
        contents.push({
          role: "user",
          parts: [{ text: msg.content }],
        });
      } else if (msg.role === "assistant") {
        const parts: any[] = [];
        if (msg.content) parts.push({ text: msg.content });
        for (const call of msg.toolCalls ?? []) {
          parts.push({ functionCall: { name: call.name, args: call.arguments } });
        }
        contents.push({
          role: "model",
          parts: parts.length > 0 ? parts : [{ text: "" }],
        });
      } else if (msg.role === "tool") {
        contents.push({
          role: "user",
          parts: [
            {
              functionResponse: {
                name: msg.toolName || msg.name || "unknown_tool",
                response: { output: msg.content },
              },
            },
          ],
        });
      }
    }

    // If contents is empty (e.g. only system message), provide default user turn
    if (contents.length === 0) {
      contents.push({ role: "user", parts: [{ text: "Proceed." }] });
    }

    const payload: Record<string, unknown> = { contents };

    if (systemInstructionText.trim()) {
      payload.systemInstruction = {
        parts: [{ text: systemInstructionText.trim() }],
      };
    }

    // Format tool declarations
    if (request.tools && request.tools.length > 0) {
      payload.tools = [
        {
          functionDeclarations: request.tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          })),
        },
      ];
    }

    const generationConfig: Record<string, unknown> = {};
    // Gemini 3 models use thinking levels and reject legacy sampling controls.
    if (!modelName.startsWith("gemini-3.") && typeof request.temperature === "number") {
      generationConfig.temperature = request.temperature;
    }
    if (typeof request.maxTokens === "number") {
      generationConfig.maxOutputTokens = request.maxTokens;
    }
    if (request.responseSchema) {
      generationConfig.responseMimeType = "application/json";
    }

    if (Object.keys(generationConfig).length > 0) {
      payload.generationConfig = generationConfig;
    }

    return payload;
  }

  // =============================================================
  // RESPONSE PARSER
  // =============================================================

  private parseGeminiResponse(
    body: any,
    modelName: string,
    request: LlmRequest,
    latencyMs: number,
  ): LlmResponse {
    const candidate = body?.candidates?.[0];
    const finishReason = candidate?.finishReason || "UNKNOWN";

    if (finishReason === "SAFETY" || finishReason === "RECITATION") {
      throw new LlmGatewayError(
        `Gemini content generation refused by safety filter (${finishReason}).`,
        {
          code: "PROVIDER_ERROR",
          provider: this.providerId,
          modelSlot: request.slot,
          isRetryable: false,
          correlationId: request.correlationId,
        },
      );
    }

    let text = "";
    const toolCalls: LlmToolCall[] = [];

    const parts = candidate?.content?.parts;
    if (Array.isArray(parts)) {
      for (const part of parts) {
        if (typeof part.text === "string") {
          text += part.text;
        }
        if (part.functionCall && typeof part.functionCall.name === "string") {
          toolCalls.push({
            id: `call_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
            name: part.functionCall.name,
            arguments: part.functionCall.args || {},
          });
        }
      }
    }

    // Usage normalization
    const meta = body?.usageMetadata;
    const usage = normalizeLlmUsage(
      meta
        ? {
            promptTokens: meta.promptTokenCount,
            completionTokens: meta.candidatesTokenCount,
            totalTokens: meta.totalTokenCount,
            cachedTokens: meta.cachedContentTokenCount,
          }
        : null,
      modelName,
    );

    // Optional structured data validation if responseSchema was specified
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

  private async handleGeminiHttpError(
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
      `Gemini API responded with HTTP status ${response.status} ${response.statusText}`;
    const providerCode = String(errBody?.error?.status ?? errBody?.error?.details?.[0]?.reason ?? "").toUpperCase();

    if (response.status === 401 || response.status === 403 ||
      (response.status === 400 &&
        (/API_KEY_INVALID|INVALID_API_KEY/.test(providerCode) ||
          /API[_ ]KEY[_ ](?:INVALID|NOT VALID)|INVALID[_ ]API[_ ]KEY/i.test(errorMsg)))) {
      throw new LlmAuthenticationError(
        `Gemini authentication failed: ${errorMsg}`,
        this.providerId,
        request.slot,
        response.status,
        correlationId,
      );
    }

    if (response.status === 429) {
      const retryHeader = response.headers.get("Retry-After");
      const retryNumericSeconds = retryHeader ? Number(retryHeader) : Number.NaN;
      const retryDateMs = retryHeader ? Date.parse(retryHeader) : Number.NaN;
      const retrySeconds = Number.isFinite(retryNumericSeconds)
        ? retryNumericSeconds
        : Number.isFinite(retryDateMs)
          ? Math.max(0, (retryDateMs - Date.now()) / 1000)
          : undefined;
      if (/quota|billing|per.?day|daily|monthly|limit:\s*0/i.test(errorMsg) || /QUOTA_EXCEEDED|BILLING/.test(providerCode)) {
        throw new LlmGatewayError(`Gemini quota exceeded: ${errorMsg}`, {
          code: "QUOTA_EXCEEDED",
          provider: this.providerId,
          modelSlot: request.slot,
          isRetryable: false,
          statusCode: response.status,
          correlationId,
        });
      }
      throw new LlmRateLimitError(
        `Gemini rate limit exceeded: ${errorMsg}`,
        this.providerId,
        request.slot,
        retrySeconds,
        correlationId,
      );
    }

    if (response.status >= 500) {
      throw new LlmProviderUnavailableError(
        `Gemini service error: ${errorMsg}`,
        this.providerId,
        request.slot,
        response.status,
        correlationId,
      );
    }

    if (response.status === 404 || /model[^\n]*(not found|unavailable|not available)/i.test(errorMsg)) {
      throw new LlmModelUnsupportedError(
        `Configured Gemini model is unavailable: ${errorMsg}`,
        this.providerId,
        request.slot,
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
