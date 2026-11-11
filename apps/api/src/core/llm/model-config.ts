import { LlmConfigurationError, LlmModelUnsupportedError } from "./errors";
import type { ModelSlot, ProviderId, LlmRequest } from "./types";

export type LlmProfile =
  | "local-balanced"
  | "local-lightweight"
  | "local-dual-model"
  | "remote-gemini"
  | "remote-openrouter"
  | "mock";

export interface ProviderModelDefaults {
  fast: string;
  reasoning: string;
}

export const DEFAULT_MODELS: Record<ProviderId, ProviderModelDefaults> = {
  ollama: { fast: "qwen3.5:9b-q4_K_M", reasoning: "qwen3.5:9b-q4_K_M" },
  gemini: { fast: "gemini-3.5-flash", reasoning: "gemini-3.5-flash" },
  openrouter: { fast: "google/gemini-2.5-flash", reasoning: "google/gemini-2.5-pro" },
  mock: { fast: "mock-fast-v1", reasoning: "mock-reasoning-v1" },
};

export const PROFILE_DEFAULTS: Record<LlmProfile, { provider: ProviderId; fast: string; reasoning: string }> = {
  "local-balanced": { provider: "ollama", fast: "qwen3.5:9b-q4_K_M", reasoning: "qwen3.5:9b-q4_K_M" },
  "local-lightweight": { provider: "ollama", fast: "qwen3.5:4b", reasoning: "qwen3.5:4b" },
  "local-dual-model": { provider: "ollama", fast: "qwen3.5:4b", reasoning: "qwen3.5:9b-q4_K_M" },
  "remote-gemini": { provider: "gemini", fast: DEFAULT_MODELS.gemini.fast, reasoning: DEFAULT_MODELS.gemini.reasoning },
  "remote-openrouter": { provider: "openrouter", fast: DEFAULT_MODELS.openrouter.fast, reasoning: DEFAULT_MODELS.openrouter.reasoning },
  mock: { provider: "mock", fast: DEFAULT_MODELS.mock.fast, reasoning: DEFAULT_MODELS.mock.reasoning },
};

export interface ModelCapability {
  supportsTools: boolean;
  supportsStructuredOutput: boolean;
  supportsSystemInstruction: boolean;
  maxContextTokens: number;
}

const DEFAULT_CAPABILITY: ModelCapability = {
  supportsTools: true,
  supportsStructuredOutput: true,
  supportsSystemInstruction: true,
  maxContextTokens: 128_000,
};

const UNSUPPORTED_TOOL_MODELS = [
  "deepseek/deepseek-r1-zero",
  "openai/o1-preview",
  "anthropic/claude-3-haiku-vision",
];

export interface LlmGatewayConfig {
  provider: ProviderId;
  profile: LlmProfile;
  geminiApiKey?: string;
  openrouterApiKey?: string;
  fastModel: string;
  reasoningModel: string;
  timeoutMs: number;
  maxRetries: number;
  ollamaBaseUrl: string;
  ollamaNumCtx: number;
  ollamaKeepAlive: string;
  ollamaMaxConcurrentRequests: number;
  ollamaMaxQueue: number;
  ollamaFastMaxTokens: number;
  ollamaReasoningMaxTokens: number;
  ollamaFastThink: boolean;
  ollamaReasoningThink: boolean;
}

function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return parsed;
}

function booleanValue(value: string | undefined, fallback: boolean, name: string): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  if (/^(true|1)$/i.test(value)) return true;
  if (/^(false|0)$/i.test(value)) return false;
  throw new Error(`${name} must be true or false.`);
}

function parseProvider(value: string | undefined): ProviderId | undefined {
  if (!value) return undefined;
  const provider = value.toLowerCase();
  if (provider === "ollama" || provider === "gemini" || provider === "openrouter" || provider === "mock") {
    return provider;
  }
  throw new Error("LLM_PROVIDER must be ollama, gemini, openrouter, or mock.");
}

function parseProfile(value: string | undefined): LlmProfile | undefined {
  if (!value) return undefined;
  const profiles: LlmProfile[] = [
    "local-balanced", "local-lightweight", "local-dual-model", "remote-gemini", "remote-openrouter", "mock",
  ];
  if (profiles.includes(value as LlmProfile)) return value as LlmProfile;
  throw new Error(`LLM_PROFILE must be one of: ${profiles.join(", ")}.`);
}

function validateLoopbackBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("OLLAMA_BASE_URL must be a valid loopback HTTP URL.");
  }
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost", "::1"].includes(hostname) || url.username || url.password) {
    throw new Error("OLLAMA_BASE_URL must use HTTP on localhost, 127.0.0.1, or ::1 without credentials.");
  }
  return url.toString().replace(/\/$/, "");
}

/**
 * Precedence: explicit model overrides, provider-specific model overrides,
 * selected profile defaults, then provider defaults. A provider supplied in
 * constructor overrides determines its profile defaults; environment profile
 * and provider values must agree. Switching profiles is a restart-time action.
 */
export function loadLlmGatewayConfig(overrides?: Partial<LlmGatewayConfig>): LlmGatewayConfig {
  let errorProvider: ProviderId = overrides?.provider ?? "ollama";
  try {
    const explicitProvider = overrides?.provider ?? parseProvider(process.env.LLM_PROVIDER);
    const explicitProfile = overrides?.profile
      ?? (overrides?.provider ? undefined : parseProfile(process.env.LLM_PROFILE));
    const inferredProfile: LlmProfile = explicitProvider
      ? explicitProvider === "ollama" ? "local-balanced"
        : explicitProvider === "gemini" ? "remote-gemini"
          : explicitProvider === "openrouter" ? "remote-openrouter" : "mock"
      : "local-balanced";
    const profile = explicitProfile ?? inferredProfile;
    const profileDefaults = PROFILE_DEFAULTS[profile];
    const provider = explicitProvider ?? profileDefaults.provider;
    errorProvider = provider;
    if (provider !== profileDefaults.provider) {
      throw new Error(`LLM_PROFILE '${profile}' requires provider '${profileDefaults.provider}'.`);
    }

    const providerPrefix = provider.toUpperCase();
    const fastModel = overrides?.fastModel
      ?? process.env.LLM_FAST_MODEL
      ?? (provider === "ollama" ? process.env.OLLAMA_FAST_MODEL : process.env[`${providerPrefix}_FAST_MODEL`])
      ?? profileDefaults.fast;
    const reasoningModel = overrides?.reasoningModel
      ?? process.env.LLM_REASONING_MODEL
      ?? (provider === "ollama" ? process.env.OLLAMA_REASONING_MODEL : process.env[`${providerPrefix}_REASONING_MODEL`])
      ?? profileDefaults.reasoning;

    if (!fastModel.trim() || !reasoningModel.trim() || fastModel.length > 200 || reasoningModel.length > 200) {
      throw new Error("LLM model identifiers must be non-empty and at most 200 characters.");
    }
    const timeoutMs = overrides?.timeoutMs ?? positiveInteger(process.env.LLM_TIMEOUT_MS, 30_000, "LLM_TIMEOUT_MS");
    const maxRetries = overrides?.maxRetries ?? Number(process.env.LLM_MAX_RETRIES ?? 2);
    if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) {
      throw new Error("LLM_MAX_RETRIES must be an integer from 0 to 5.");
    }

    const ollamaMaxConcurrentRequests = overrides?.ollamaMaxConcurrentRequests
      ?? positiveInteger(process.env.OLLAMA_MAX_CONCURRENT_REQUESTS, 1, "OLLAMA_MAX_CONCURRENT_REQUESTS");
    if (ollamaMaxConcurrentRequests !== 1) {
      throw new Error("OLLAMA_MAX_CONCURRENT_REQUESTS must be 1 to keep local inference serialized.");
    }
    const ollamaKeepAlive = overrides?.ollamaKeepAlive ?? process.env.OLLAMA_KEEP_ALIVE ?? "10m";
    if (!/^(\d+(ms|s|m|h)|-1|0)$/.test(ollamaKeepAlive)) {
      throw new Error("OLLAMA_KEEP_ALIVE must be a duration such as 10m, or 0.");
    }
    const baseUrl = validateLoopbackBaseUrl(overrides?.ollamaBaseUrl ?? process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434");

    return {
      provider,
      profile,
      geminiApiKey: overrides?.geminiApiKey ?? process.env.GEMINI_API_KEY,
      openrouterApiKey: overrides?.openrouterApiKey ?? process.env.OPENROUTER_API_KEY,
      fastModel: fastModel.trim(),
      reasoningModel: reasoningModel.trim(),
      timeoutMs,
      maxRetries,
      ollamaBaseUrl: baseUrl,
      ollamaNumCtx: overrides?.ollamaNumCtx ?? positiveInteger(process.env.OLLAMA_NUM_CTX, 4096, "OLLAMA_NUM_CTX"),
      ollamaKeepAlive,
      ollamaMaxConcurrentRequests,
      ollamaMaxQueue: overrides?.ollamaMaxQueue ?? positiveInteger(process.env.OLLAMA_MAX_QUEUE, 4, "OLLAMA_MAX_QUEUE"),
      ollamaFastMaxTokens: overrides?.ollamaFastMaxTokens ?? positiveInteger(process.env.OLLAMA_FAST_MAX_TOKENS, 128, "OLLAMA_FAST_MAX_TOKENS"),
      ollamaReasoningMaxTokens: overrides?.ollamaReasoningMaxTokens ?? positiveInteger(process.env.OLLAMA_REASONING_MAX_TOKENS, 512, "OLLAMA_REASONING_MAX_TOKENS"),
      ollamaFastThink: overrides?.ollamaFastThink ?? booleanValue(process.env.OLLAMA_ROUTING_THINK, false, "OLLAMA_ROUTING_THINK"),
      ollamaReasoningThink: overrides?.ollamaReasoningThink ?? booleanValue(process.env.OLLAMA_REASONING_THINK, false, "OLLAMA_REASONING_THINK"),
    };
  } catch (error) {
    if (error instanceof LlmConfigurationError) throw error;
    const message = error instanceof Error ? error.message : "Invalid LLM configuration.";
    throw new LlmConfigurationError(message, errorProvider, "FAST");
  }
}

export function resolveModelName(
  slot: ModelSlot,
  config: Pick<LlmGatewayConfig, "provider" | "fastModel" | "reasoningModel">,
): string {
  if (slot === "FAST") return config.fastModel;
  if (slot === "REASONING") return config.reasoningModel;
  throw new LlmConfigurationError(`Unsupported model slot '${slot}'. Expected 'FAST' or 'REASONING'.`, config.provider, slot);
}

export function validateModelCapabilities(provider: ProviderId, modelName: string, request: LlmRequest): void {
  const normalized = modelName.toLowerCase();
  if (request.tools?.length && UNSUPPORTED_TOOL_MODELS.some((model) => normalized.includes(model))) {
    throw new LlmModelUnsupportedError(
      `Model '${modelName}' via provider '${provider}' does not support structured tool calling.`,
      provider,
      request.slot,
      request.correlationId,
    );
  }
  void DEFAULT_CAPABILITY;
}
