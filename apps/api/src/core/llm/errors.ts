import type { ModelSlot, ProviderId } from "./types";

// =============================================================
// ERROR CODES
// =============================================================

export type LlmErrorCode =
  | "INVALID_CONFIGURATION"
  | "AUTHENTICATION_FAILED"
  | "RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "REQUEST_TIMEOUT"
  | "REQUEST_CANCELLED"
  | "MODEL_UNSUPPORTED"
  | "INVALID_TOOL_CALL"
  | "INVALID_RESPONSE"
  | "QUOTA_EXCEEDED"
  | "PROVIDER_ERROR"
  | "MOCK_FIXTURE_MISMATCH";

export interface LlmErrorOptions {
  code: LlmErrorCode;
  provider: ProviderId;
  modelSlot: ModelSlot;
  isRetryable: boolean;
  attempts?: number;
  statusCode?: number;
  correlationId?: string;
  cause?: unknown;
}

// =============================================================
// BASE LLM GATEWAY ERROR
// =============================================================

export class LlmGatewayError extends Error {
  public readonly code: LlmErrorCode;
  public readonly provider: ProviderId;
  public readonly modelSlot: ModelSlot;
  public readonly isRetryable: boolean;
  public readonly attempts: number;
  public readonly statusCode?: number;
  public readonly correlationId?: string;

  constructor(message: string, options: LlmErrorOptions) {
    // Sanitize any potential API secrets or sensitive header patterns
    const safeMessage = LlmGatewayError.sanitizeMessage(message);
    super(safeMessage);
    this.name = "LlmGatewayError";
    this.code = options.code;
    this.provider = options.provider;
    this.modelSlot = options.modelSlot;
    this.isRetryable = options.isRetryable;
    this.attempts = options.attempts ?? 1;
    this.statusCode = options.statusCode;
    this.correlationId = options.correlationId;

    if (options.cause) {
      this.cause = options.cause;
    }
  }

  /**
   * Sanitizes error messages to prevent credential, token, or auth header leakage.
   */
  public static sanitizeMessage(msg: string): string {
    return msg
      .replace(/AIza[0-9A-Za-z-_]{35}/g, "[REDACTED_API_KEY]")
      .replace(/sk-or-v1-[0-9a-f]{64}/g, "[REDACTED_OPENROUTER_KEY]")
      .replace(/Bearer\s+[A-Za-z0-9-_.]+/gi, "Bearer [REDACTED]")
      .replace(/key=[^&\s"'<>]+/gi, "key=[REDACTED]")
      .replace(/AQ\.[A-Za-z0-9._-]{20,}/g, "[REDACTED_API_KEY]");
  }
}

/** Stable user-facing descriptions; provider details stay in sanitized diagnostics. */
export function publicLlmFailure(error: LlmGatewayError): { code: string; message: string } {
  const providerName = error.provider === "ollama"
    ? "Local inference"
    : error.provider === "openrouter" ? "OpenRouter" : error.provider === "gemini" ? "Gemini" : "Test model";
  switch (error.code) {
    case "QUOTA_EXCEEDED":
      return { code: error.code, message: `${providerName} quota is exhausted. Check the provider quota or billing, then retry.` };
    case "RATE_LIMITED":
      return { code: error.code, message: `${providerName} is rate limiting requests. Wait briefly and try again.` };
    case "PROVIDER_UNAVAILABLE":
      return { code: error.code, message: error.provider === "ollama"
        ? "The local Ollama service is unavailable. Start Ollama and try again."
        : `${providerName} is temporarily unavailable. Please try again shortly.` };
    case "AUTHENTICATION_FAILED":
      return { code: error.code, message: `${providerName} rejected the configured credentials. Ask an administrator to check the provider key.` };
    case "MODEL_UNSUPPORTED":
      return { code: error.code, message: error.provider === "ollama"
        ? "The configured local model is missing or does not support this operation. Ask an administrator to check Ollama models."
        : `The configured ${providerName} model is unavailable. Ask an administrator to check model configuration.` };
    case "REQUEST_TIMEOUT":
      return { code: error.code, message: `${providerName} request timed out. Please try again.` };
    case "INVALID_CONFIGURATION":
      return { code: error.code, message: "The AI provider configuration is invalid. Ask an administrator to review it." };
    default:
      return { code: error.code, message: "The AI provider could not complete this request." };
  }
}

// =============================================================
// SPECIALIZED ERROR CLASSES
// =============================================================

export class LlmConfigurationError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    correlationId?: string,
  ) {
    super(message, {
      code: "INVALID_CONFIGURATION",
      provider,
      modelSlot,
      isRetryable: false,
      correlationId,
    });
    this.name = "LlmConfigurationError";
  }
}

export class LlmAuthenticationError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    statusCode = 401,
    correlationId?: string,
  ) {
    super(message, {
      code: "AUTHENTICATION_FAILED",
      provider,
      modelSlot,
      isRetryable: false,
      statusCode,
      correlationId,
    });
    this.name = "LlmAuthenticationError";
  }
}

export class LlmRateLimitError extends LlmGatewayError {
  public readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    retryAfterSeconds?: number,
    correlationId?: string,
  ) {
    super(message, {
      code: "RATE_LIMITED",
      provider,
      modelSlot,
      isRetryable: true,
      statusCode: 429,
      correlationId,
    });
    this.name = "LlmRateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class LlmProviderUnavailableError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    statusCode = 503,
    correlationId?: string,
  ) {
    super(message, {
      code: "PROVIDER_UNAVAILABLE",
      provider,
      modelSlot,
      isRetryable: true,
      statusCode,
      correlationId,
    });
    this.name = "LlmProviderUnavailableError";
  }
}

export class LlmTimeoutError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    attempts = 1,
    correlationId?: string,
  ) {
    super(message, {
      code: "REQUEST_TIMEOUT",
      provider,
      modelSlot,
      isRetryable: true,
      statusCode: 408,
      attempts,
      correlationId,
    });
    this.name = "LlmTimeoutError";
  }
}

export class LlmCancelledError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    correlationId?: string,
  ) {
    super(message, {
      code: "REQUEST_CANCELLED",
      provider,
      modelSlot,
      isRetryable: false,
      correlationId,
    });
    this.name = "LlmCancelledError";
  }
}

export class LlmModelUnsupportedError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    correlationId?: string,
  ) {
    super(message, {
      code: "MODEL_UNSUPPORTED",
      provider,
      modelSlot,
      isRetryable: false,
      statusCode: 400,
      correlationId,
    });
    this.name = "LlmModelUnsupportedError";
  }
}

export class LlmInvalidToolCallError extends LlmGatewayError {
  public readonly toolName: string;
  public readonly validationErrors?: string[];

  constructor(
    message: string,
    toolName: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    validationErrors?: string[],
    correlationId?: string,
  ) {
    super(message, {
      code: "INVALID_TOOL_CALL",
      provider,
      modelSlot,
      isRetryable: false,
      statusCode: 422,
      correlationId,
    });
    this.name = "LlmInvalidToolCallError";
    this.toolName = toolName;
    this.validationErrors = validationErrors;
  }
}

export class LlmInvalidResponseError extends LlmGatewayError {
  constructor(
    message: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    correlationId?: string,
  ) {
    super(message, {
      code: "INVALID_RESPONSE",
      provider,
      modelSlot,
      isRetryable: false,
      statusCode: 502,
      correlationId,
    });
    this.name = "LlmInvalidResponseError";
  }
}

export class LlmQuotaExceededError extends LlmGatewayError {
  public readonly universityId: string;

  constructor(
    message: string,
    universityId: string,
    provider: ProviderId,
    modelSlot: ModelSlot,
    correlationId?: string,
  ) {
    super(message, {
      code: "QUOTA_EXCEEDED",
      provider,
      modelSlot,
      isRetryable: false,
      statusCode: 402,
      correlationId,
    });
    this.name = "LlmQuotaExceededError";
    this.universityId = universityId;
  }
}

export type MockMismatchCategory =
  | "MESSAGE"
  | "SLOT"
  | "TOOLS"
  | "EXHAUSTED"
  | "UNEXPECTED";

export interface MockMismatchDetails {
  scenarioId?: string;
  turnId?: string | number;
  category: MockMismatchCategory;
  expected?: unknown;
  received?: unknown;
}

export class LlmMockMismatchError extends LlmGatewayError {
  public readonly details: MockMismatchDetails;

  constructor(
    message: string,
    details: MockMismatchDetails,
    modelSlot: ModelSlot = "FAST",
    correlationId?: string,
  ) {
    super(message, {
      code: "MOCK_FIXTURE_MISMATCH",
      provider: "mock",
      modelSlot,
      isRetryable: false,
      statusCode: 400,
      correlationId,
    });
    this.name = "LlmMockMismatchError";
    this.details = details;
  }
}


