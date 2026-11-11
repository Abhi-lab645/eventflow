import { randomUUID } from "node:crypto";
import { zodToJsonSchema } from "zod-to-json-schema";
import type { ILlmProviderAdapter, ProviderGenerateOptions } from "./provider.interface";
import type { LlmMessage, LlmRequest, LlmResponse, LlmToolCall, ProviderId } from "./types";
import type { LlmGatewayConfig } from "./model-config";
import { loadLlmGatewayConfig, validateModelCapabilities } from "./model-config";
import { normalizeLlmUsage } from "./usage";
import {
  LlmCancelledError,
  LlmGatewayError,
  LlmInvalidResponseError,
  LlmInvalidToolCallError,
  LlmAuthenticationError,
  LlmModelUnsupportedError,
  LlmProviderUnavailableError,
  LlmRateLimitError,
  LlmTimeoutError,
} from "./errors";

interface ScheduledResult<T> {
  result: T;
  queueWaitMs: number;
  modelSwitchMs: number;
}

interface QueueJob<T> {
  model: string;
  enqueuedAt: number;
  timeoutMs: number;
  signal?: AbortSignal;
  execute: (previousModel: string | undefined, queueWaitMs: number) => Promise<{ value: T; modelSwitchMs?: number }>;
  resolve: (value: ScheduledResult<T>) => void;
  reject: (error: Error) => void;
  timer?: ReturnType<typeof setTimeout>;
  abortHandler?: () => void;
}

/** One FIFO slot per local endpoint. Queued time is charged against each request deadline. */
export class OllamaInferenceScheduler {
  private readonly queue: QueueJob<unknown>[] = [];
  private active = false;
  private loadedModel?: string;

  constructor(private readonly maxQueue = 4) {}

  get currentModel(): string | undefined {
    return this.loadedModel;
  }

  run<T>(params: {
    model: string;
    timeoutMs: number;
    signal?: AbortSignal;
    execute: (previousModel: string | undefined, queueWaitMs: number) => Promise<{ value: T; modelSwitchMs?: number }>;
  }): Promise<ScheduledResult<T>> {
    if (params.signal?.aborted) {
      return Promise.reject(new LlmCancelledError("Local inference was cancelled before queueing.", "ollama", "FAST"));
    }
    if (this.queue.length >= this.maxQueue) {
      return Promise.reject(new LlmGatewayError("The local inference queue is full.", {
        code: "PROVIDER_ERROR", provider: "ollama", modelSlot: "FAST", isRetryable: false, statusCode: 503,
      }));
    }

    return new Promise<ScheduledResult<T>>((resolve, reject) => {
      const job: QueueJob<T> = {
        ...params,
        enqueuedAt: Date.now(),
        resolve,
        reject,
      };
      job.timer = setTimeout(() => {
        const index = this.queue.indexOf(job as QueueJob<unknown>);
        if (index >= 0) this.queue.splice(index, 1);
        job.signal?.removeEventListener("abort", job.abortHandler!);
        reject(new LlmTimeoutError("Local inference expired while waiting in the model queue.", "ollama", "FAST"));
      }, params.timeoutMs);
      job.abortHandler = () => {
        const index = this.queue.indexOf(job as QueueJob<unknown>);
        if (index >= 0) {
          this.queue.splice(index, 1);
          clearTimeout(job.timer);
          reject(new LlmCancelledError("Local inference was cancelled while queued.", "ollama", "FAST"));
        }
      };
      params.signal?.addEventListener("abort", job.abortHandler, { once: true });
      this.queue.push(job as QueueJob<unknown>);
      void this.drain();
    });
  }

  private async drain(): Promise<void> {
    if (this.active) return;
    const job = this.queue.shift();
    if (!job) return;
    this.active = true;
    clearTimeout(job.timer);
    job.signal?.removeEventListener("abort", job.abortHandler!);
    const queueWaitMs = Date.now() - job.enqueuedAt;
    const previousModel = this.loadedModel;
    const modelSwitchMs = previousModel && previousModel !== job.model ? queueWaitMs : 0;
    if (previousModel !== job.model) this.loadedModel = undefined;
    try {
      if (job.signal?.aborted) throw new LlmCancelledError("Local inference was cancelled before dispatch.", "ollama", "FAST");
      const executed = await job.execute(previousModel, queueWaitMs);
      this.loadedModel = job.model;
      job.resolve({ result: executed.value, queueWaitMs, modelSwitchMs: executed.modelSwitchMs ?? 0 });
    } catch (error) {
      if (previousModel === job.model) this.loadedModel = previousModel;
      throwIfJobError(job, error);
    } finally {
      this.active = false;
      void this.drain();
    }
  }
}

function throwIfJobError(job: QueueJob<unknown>, error: unknown): void {
  job.reject(error instanceof Error ? error : new Error("Local inference failed."));
}

const schedulers = new Map<string, OllamaInferenceScheduler>();
function schedulerFor(baseUrl: string, maxQueue: number): OllamaInferenceScheduler {
  let scheduler = schedulers.get(baseUrl);
  if (!scheduler) {
    scheduler = new OllamaInferenceScheduler(maxQueue);
    schedulers.set(baseUrl, scheduler);
  }
  return scheduler;
}

export interface OllamaAdapterOptions {
  config?: Partial<LlmGatewayConfig>;
  fetchFn?: typeof fetch;
  scheduler?: OllamaInferenceScheduler;
}

export class OllamaAdapter implements ILlmProviderAdapter {
  readonly providerId: ProviderId = "ollama";
  private readonly config: LlmGatewayConfig;
  private readonly fetchFn: typeof fetch;
  private readonly scheduler: OllamaInferenceScheduler;

  constructor(options: OllamaAdapterOptions = {}) {
    this.config = loadLlmGatewayConfig(options.config);
    this.fetchFn = options.fetchFn ?? fetch;
    this.scheduler = options.scheduler ?? schedulerFor(this.config.ollamaBaseUrl, this.config.ollamaMaxQueue);
  }

  checkCapabilities(modelName: string, request: LlmRequest): void {
    if (request.tools?.length && this.config.ollamaNumCtx < 1024) {
      throw new LlmModelUnsupportedError("The configured local context window is too small for tool calling.", this.providerId, request.slot, request.correlationId);
    }
    validateModelCapabilities(this.providerId, modelName, request);
  }

  async generate(request: LlmRequest, modelName: string, options?: ProviderGenerateOptions): Promise<LlmResponse> {
    const startedAt = Date.now();
    this.checkCapabilities(modelName, request);
    const timeoutMs = options?.timeoutMs ?? this.config.timeoutMs;
    const deadline = startedAt + timeoutMs;
    const fetchFn = options?.fetchFn ?? this.fetchFn;

    const scheduled = await this.scheduler.run({
      model: modelName,
      timeoutMs,
      signal: options?.signal,
      execute: async (previousModel, queueWaitMs) => {
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) throw new LlmTimeoutError("Local inference exceeded its deadline in the queue.", this.providerId, request.slot, 1, request.correlationId);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), remainingMs);
        const abortHandler = () => controller.abort();
        options?.signal?.addEventListener("abort", abortHandler, { once: true });
        let unloadDurationMs = 0;
        try {
          if (previousModel && previousModel !== modelName) {
            const unloadStarted = Date.now();
            await this.unloadModel(previousModel, fetchFn, controller.signal, request);
            unloadDurationMs = Date.now() - unloadStarted;
          }
          const response = await fetchFn(`${this.config.ollamaBaseUrl}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(this.buildPayload(request, modelName)),
            signal: controller.signal,
          });
          if (!response.ok) await this.handleHttpError(response, request);
          let body: any;
          try {
            body = await response.json();
          } catch {
            throw new LlmInvalidResponseError("Ollama returned an invalid JSON response.", this.providerId, request.slot, request.correlationId);
          }
          return { value: { body, queueWaitMs }, modelSwitchMs: unloadDurationMs };
        } catch (error: any) {
          if (options?.signal?.aborted) throw new LlmCancelledError("Local inference was cancelled.", this.providerId, request.slot, request.correlationId);
          if (controller.signal.aborted) throw new LlmTimeoutError(`Local inference timed out after ${timeoutMs}ms.`, this.providerId, request.slot, 1, request.correlationId);
          if (error instanceof LlmGatewayError) throw error;
          throw new LlmProviderUnavailableError("Cannot connect to the local Ollama service at the configured loopback address.", this.providerId, request.slot, 503, request.correlationId);
        } finally {
          clearTimeout(timeout);
          options?.signal?.removeEventListener("abort", abortHandler);
        }
      },
    });

    const { body, queueWaitMs } = scheduled.result;
    return this.parseResponse(body, modelName, request, Date.now() - startedAt, queueWaitMs, scheduled.modelSwitchMs);
  }

  private buildPayload(request: LlmRequest, modelName: string): Record<string, unknown> {
    const messages: Record<string, unknown>[] = [];
    const systemInstruction = request.systemInstruction?.trim();
    if (systemInstruction) messages.push({ role: "system", content: systemInstruction });

    for (const message of request.messages) {
      messages.push(this.toOllamaMessage(message));
    }

    const configuredOutput = request.slot === "FAST" ? this.config.ollamaFastMaxTokens : this.config.ollamaReasoningMaxTokens;
    const requestedOutput = request.maxTokens ?? configuredOutput;
    const numPredict = Math.min(requestedOutput, configuredOutput);
    const payload: Record<string, unknown> = {
      model: modelName,
      messages,
      stream: false,
      think: request.slot === "FAST" ? this.config.ollamaFastThink : this.config.ollamaReasoningThink,
      keep_alive: this.config.ollamaKeepAlive,
      options: {
        num_ctx: this.config.ollamaNumCtx,
        num_predict: numPredict,
        temperature: request.temperature ?? 0.2,
      },
    };
    if (request.tools?.length) {
      payload.tools = request.tools.map((tool) => ({
        type: "function",
        function: { name: tool.name, description: tool.description, parameters: tool.parameters },
      }));
    }
    if (request.responseSchema && !request.tools?.length) {
      const schema = zodToJsonSchema(request.responseSchema, { $refStrategy: "none" }) as Record<string, unknown>;
      const { $schema: _schema, ...jsonSchema } = schema;
      payload.format = jsonSchema;
    }
    return payload;
  }

  private toOllamaMessage(message: LlmMessage): Record<string, unknown> {
    if (message.role === "tool") {
      return { role: "tool", tool_name: message.toolName || message.name || "unknown_tool", content: message.content };
    }
    if (message.role === "assistant" && message.toolCalls?.length) {
      return {
        role: "assistant",
        content: message.content,
        tool_calls: message.toolCalls.map((call) => ({
          function: { name: call.name, arguments: call.arguments },
        })),
      };
    }
    return { role: message.role, content: message.content };
  }

  private async unloadModel(model: string, fetchFn: typeof fetch, signal: AbortSignal, request: LlmRequest): Promise<void> {
    let response: Response;
    try {
      response = await fetchFn(`${this.config.ollamaBaseUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt: "", stream: false, keep_alive: 0, options: { num_predict: 0 } }),
        signal,
      });
    } catch {
      throw new LlmProviderUnavailableError("Ollama could not release the previous local model.", this.providerId, request.slot, 503, request.correlationId);
    }
    if (!response.ok) {
      throw new LlmProviderUnavailableError("Ollama could not release the previous local model.", this.providerId, request.slot, response.status, request.correlationId);
    }
    await response.body?.cancel().catch(() => undefined);
  }

  private async handleHttpError(response: Response, request: LlmRequest): Promise<never> {
    const status = response.status;
    await response.body?.cancel().catch(() => undefined);
    if (status === 404) {
      throw new LlmModelUnsupportedError("The configured model is not installed in Ollama.", this.providerId, request.slot, request.correlationId);
    }
    if (status === 401 || status === 403) {
      throw new LlmAuthenticationError("Ollama rejected the local request authorization.", this.providerId, request.slot, status, request.correlationId);
    }
    if (status === 429) throw new LlmRateLimitError("Ollama is busy. Wait for the local inference queue and retry.", this.providerId, request.slot, undefined, request.correlationId);
    if (status === 503) throw new LlmProviderUnavailableError("Ollama is temporarily unable to serve this model.", this.providerId, request.slot, status, request.correlationId);
    throw new LlmGatewayError(`Ollama rejected the request (HTTP ${status}).`, {
      code: status === 400 ? "INVALID_RESPONSE" : "PROVIDER_ERROR",
      provider: this.providerId,
      modelSlot: request.slot,
      isRetryable: false,
      statusCode: status,
      correlationId: request.correlationId,
    });
  }

  private parseResponse(
    body: any,
    modelName: string,
    request: LlmRequest,
    latencyMs: number,
    queueWaitMs: number,
    modelSwitchMs: number,
  ): LlmResponse {
    const message = body?.message;
    if (!message || typeof message !== "object") {
      throw new LlmInvalidResponseError("Ollama response did not contain a message.", this.providerId, request.slot, request.correlationId);
    }
    const text = typeof message.content === "string" ? message.content : "";
    const toolCalls: LlmToolCall[] = [];
    if (message.tool_calls !== undefined && !Array.isArray(message.tool_calls)) {
      throw new LlmInvalidToolCallError("Ollama returned malformed tool-call data.", "unknown", this.providerId, request.slot, undefined, request.correlationId);
    }
    for (const proposal of message.tool_calls ?? []) {
      const name = proposal?.function?.name;
      const rawArguments = proposal?.function?.arguments;
      let args: unknown = rawArguments;
      if (typeof rawArguments === "string") {
        try { args = JSON.parse(rawArguments); } catch {
          throw new LlmInvalidToolCallError("Ollama returned malformed JSON tool arguments.", String(name ?? "unknown"), this.providerId, request.slot, undefined, request.correlationId);
        }
      }
      if (!name || !args || typeof args !== "object" || Array.isArray(args)) {
        throw new LlmInvalidToolCallError("Ollama returned an invalid tool call.", String(name ?? "unknown"), this.providerId, request.slot, undefined, request.correlationId);
      }
      toolCalls.push({ id: typeof proposal.id === "string" && proposal.id.trim() ? proposal.id : `ollama_${randomUUID()}`, name, arguments: args as Record<string, unknown> });
    }

    let structuredData: unknown;
    if (request.responseSchema && text.trim()) {
      try { structuredData = request.responseSchema.parse(JSON.parse(text)); }
      catch { throw new LlmInvalidResponseError("Ollama response did not match the requested structured output.", this.providerId, request.slot, request.correlationId); }
    }
    const promptEvalMs = nanosecondsToMs(body.prompt_eval_duration);
    const generationMs = nanosecondsToMs(body.eval_duration);
    const loadMs = nanosecondsToMs(body.load_duration);
    const promptTokens = nonnegativeInteger(body.prompt_eval_count);
    const completionTokens = nonnegativeInteger(body.eval_count);
    const usage = normalizeLlmUsage(promptTokens === null && completionTokens === null ? null : {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens !== null && completionTokens !== null ? promptTokens + completionTokens : null,
    }, modelName);

    return {
      provider: this.providerId,
      modelName,
      modelSlot: request.slot,
      text,
      toolCalls,
      finishReason: typeof body.done_reason === "string" ? body.done_reason : body.done === true ? "stop" : "unknown",
      usage,
      structuredData,
      attempts: 1,
      latencyMs,
      metrics: {
        queueWaitMs,
        modelSwitchMs,
        modelLoadMs: loadMs ?? modelSwitchMs,
        promptEvalMs,
        generationMs,
        tokensPerSecond: generationMs && completionTokens !== null ? completionTokens / (generationMs / 1000) : null,
      },
    };
  }
}

function nonnegativeInteger(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function nanosecondsToMs(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value / 1_000_000 : null;
}
