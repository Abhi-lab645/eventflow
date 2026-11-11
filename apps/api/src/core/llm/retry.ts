import {
  LlmGatewayError,
  LlmRateLimitError,
  LlmCancelledError,
  LlmTimeoutError,
} from "./errors";
import type { ModelSlot, ProviderId } from "./types";

export interface RetryOptions {
  maxRetries: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  provider: ProviderId;
  modelSlot: ModelSlot;
  signal?: AbortSignal;
  correlationId?: string;
  deadlineAt?: number;
  onRetry?: (attempt: number, delayMs: number, error: unknown) => void;
}

/**
 * Calculates exponential backoff with jitter.
 */
export function calculateBackoffDelay(
  attempt: number,
  baseDelayMs = 500,
  maxDelayMs = 8000,
  retryAfterSeconds?: number,
): number {
  if (typeof retryAfterSeconds === "number" && retryAfterSeconds > 0) {
    return retryAfterSeconds * 1000;
  }

  // delay = min(maxDelayMs, baseDelayMs * 2^(attempt-1)) + jitter
  const exp = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt - 1));
  const jitter = Math.floor(Math.random() * 250);
  return Math.min(exp + jitter, maxDelayMs);
}

/**
 * Determines whether an error is safe and eligible for automatic retry.
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof LlmGatewayError) {
    return error.isRetryable;
  }

  if (error instanceof Error) {
    // Network / socket level errors
    const msg = error.message.toLowerCase();
    const isNetwork =
      msg.includes("econnreset") ||
      msg.includes("etimedout") ||
      msg.includes("econnrefused") ||
      msg.includes("fetch failed") ||
      msg.includes("socket hang up");
    return isNetwork;
  }

  return false;
}

/**
 * Cancellable async sleep helper.
 */
export async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    throw new Error("Aborted");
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
      reject(new Error("Aborted"));
    };

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

export interface RetryExecutionResult<T> {
  result: T;
  attempts: number;
}

/**
 * Executes a function with bounded retries and exponential backoff.
 */
export async function executeWithRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions,
): Promise<RetryExecutionResult<T>> {
  const {
    maxRetries,
    baseDelayMs = 500,
    maxDelayMs = 8000,
    provider,
    modelSlot,
    signal,
    correlationId,
    deadlineAt,
    onRetry,
  } = options;

  let attempt = 0;
  const maxAttempts = maxRetries + 1;

  while (attempt < maxAttempts) {
    attempt++;

    if (deadlineAt !== undefined && Date.now() >= deadlineAt) {
      throw new LlmTimeoutError("LLM retry budget elapsed before provider retry.", provider, modelSlot, attempt - 1, correlationId);
    }

    // Check for explicit caller cancellation prior to attempt
    if (signal?.aborted) {
      throw new LlmCancelledError(
        "Request cancelled by caller before execution.",
        provider,
        modelSlot,
        correlationId,
      );
    }

    try {
      const result = await fn(attempt);
      return { result, attempts: attempt };
    } catch (err) {
      // Re-check cancellation: if caller aborted during request
      if (signal?.aborted) {
        throw new LlmCancelledError(
          "Request was cancelled by caller.",
          provider,
          modelSlot,
          correlationId,
        );
      }

      // If attempts exhausted or error is non-retryable, re-throw immediately
      const retryable = isRetryableError(err);
      if (attempt >= maxAttempts || !retryable) {
        throw err;
      }

      // Determine retry-after or backoff delay
      let retryAfter: number | undefined;
      if (err instanceof LlmRateLimitError && err.retryAfterSeconds) {
        retryAfter = err.retryAfterSeconds;
      }

      const delayMs = calculateBackoffDelay(
        attempt,
        baseDelayMs,
        maxDelayMs,
        retryAfter,
      );

      if (deadlineAt !== undefined && Date.now() + delayMs >= deadlineAt) {
        throw err;
      }

      if (onRetry) {
        onRetry(attempt, delayMs, err);
      }

      try {
        await sleep(delayMs, signal);
      } catch {
        // Sleep aborted by caller
        throw new LlmCancelledError(
          "Request cancelled during retry backoff sleep.",
          provider,
          modelSlot,
          correlationId,
        );
      }
    }
  }

  // Fallback timeout error if loop exits unexpectedly
  throw new LlmTimeoutError(
    `Execution exceeded maximum attempts (${maxAttempts}).`,
    provider,
    modelSlot,
    attempt,
    correlationId,
  );
}
