import type { LlmRequest, LlmResponse, ProviderId } from "./types";

export interface ProviderGenerateOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
}

export interface ILlmProviderAdapter {
  readonly providerId: ProviderId;

  /**
   * Generates a normalized response from the underlying provider API.
   */
  generate(
    request: LlmRequest,
    modelName: string,
    options?: ProviderGenerateOptions,
  ): Promise<LlmResponse>;

  /**
   * Verifies that the target model supports all features requested (e.g. tools, system prompt).
   * Throws LlmModelUnsupportedError if incompatible.
   */
  checkCapabilities(modelName: string, request: LlmRequest): void;
}

