import { calculateTokenSpendPaise } from "../quota.service";
import type { LlmUsage } from "./types";

// =============================================================
// TOKEN USAGE NORMALIZATION & ACCOUNTING
// =============================================================

export interface RawProviderUsage {
  promptTokens?: number | null;
  completionTokens?: number | null;
  totalTokens?: number | null;
  reasoningTokens?: number | null;
  cachedTokens?: number | null;
}

/**
 * Normalizes raw provider usage into standard LlmUsage.
 * Strictly preserves null when usage is absent; never fabricates zero.
 */
export function normalizeLlmUsage(
  raw: RawProviderUsage | null | undefined,
  modelName: string,
): LlmUsage {
  if (!raw) {
    return {
      promptTokens: null,
      completionTokens: null,
      totalTokens: null,
      reasoningTokens: null,
      cachedTokens: null,
      estimatedSpendPaise: null,
    };
  }

  const promptTokens =
    typeof raw.promptTokens === "number" && !isNaN(raw.promptTokens)
      ? raw.promptTokens
      : null;

  const completionTokens =
    typeof raw.completionTokens === "number" && !isNaN(raw.completionTokens)
      ? raw.completionTokens
      : null;

  const totalTokens =
    typeof raw.totalTokens === "number" && !isNaN(raw.totalTokens)
      ? raw.totalTokens
      : promptTokens !== null && completionTokens !== null
        ? promptTokens + completionTokens
        : null;

  const reasoningTokens =
    typeof raw.reasoningTokens === "number" && !isNaN(raw.reasoningTokens)
      ? raw.reasoningTokens
      : null;

  const cachedTokens =
    typeof raw.cachedTokens === "number" && !isNaN(raw.cachedTokens)
      ? raw.cachedTokens
      : null;

  let estimatedSpendPaise: bigint | null = null;
  if (promptTokens !== null || completionTokens !== null) {
    estimatedSpendPaise = calculateTokenSpendPaise(
      modelName,
      promptTokens ?? 0,
      completionTokens ?? 0,
    );
  }

  return {
    promptTokens,
    completionTokens,
    totalTokens,
    reasoningTokens,
    cachedTokens,
    estimatedSpendPaise,
  };
}

/**
 * Aggregates token usage across multiple attempts (e.g. following retries).
 */
export function aggregateAttemptUsage(
  usages: LlmUsage[],
  modelName: string,
): LlmUsage {
  if (usages.length === 0) {
    return normalizeLlmUsage(null, modelName);
  }

  if (usages.length === 1) {
    return usages[0]!;
  }

  let totalPrompt = 0;
  let totalCompletion = 0;
  let totalTotal = 0;
  let totalReasoning = 0;
  let totalCached = 0;
  let hasValidUsage = false;

  for (const u of usages) {
    if (u.promptTokens !== null) {
      totalPrompt += u.promptTokens;
      hasValidUsage = true;
    }
    if (u.completionTokens !== null) {
      totalCompletion += u.completionTokens;
      hasValidUsage = true;
    }
    if (u.totalTokens !== null) {
      totalTotal += u.totalTokens;
      hasValidUsage = true;
    }
    if (u.reasoningTokens) {
      totalReasoning += u.reasoningTokens;
    }
    if (u.cachedTokens) {
      totalCached += u.cachedTokens;
    }
  }

  if (!hasValidUsage) {
    return normalizeLlmUsage(null, modelName);
  }

  const estimatedSpendPaise = calculateTokenSpendPaise(
    modelName,
    totalPrompt,
    totalCompletion,
  );

  return {
    promptTokens: totalPrompt,
    completionTokens: totalCompletion,
    totalTokens: totalTotal > 0 ? totalTotal : totalPrompt + totalCompletion,
    reasoningTokens: totalReasoning > 0 ? totalReasoning : null,
    cachedTokens: totalCached > 0 ? totalCached : null,
    estimatedSpendPaise,
  };
}

