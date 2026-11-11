import { z } from "zod";
import type { RiskTier } from "@eventflow/shared";

// =============================================================
// MODEL SLOTS & PROVIDERS
// =============================================================

export type ModelSlot = "FAST" | "REASONING";

export const ModelSlotEnum = {
  FAST: "FAST",
  REASONING: "REASONING",
} as const;

export type ProviderId = "ollama" | "gemini" | "openrouter" | "mock";

export const ProviderIdEnum = {
  OLLAMA: "ollama",
  GEMINI: "gemini",
  OPENROUTER: "openrouter",
  MOCK: "mock",
} as const;

// =============================================================
// CONVERSATION & MESSAGE TYPES
// =============================================================

export type LlmMessageRole = "system" | "user" | "assistant" | "tool";

export interface LlmMessage {
  role: LlmMessageRole;
  content: string;
  name?: string;
  toolCallId?: string;
  toolName?: string;
  toolCalls?: LlmToolCall[];
}

export const LlmMessageSchema = z.object({
  role: z.enum(["system", "user", "assistant", "tool"]),
  content: z.string(),
  name: z.string().optional(),
  toolCallId: z.string().optional(),
  toolName: z.string().optional(),
  toolCalls: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    arguments: z.record(z.unknown()),
  })).optional(),
});

// =============================================================
// TOOL CALLING DECLARATIONS & PROPOSALS
// =============================================================

export interface LlmToolDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  riskTier?: RiskTier;
  permissionCode?: string | null;
  isHumanOnly?: boolean;
}

export const LlmToolDeclarationSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  parameters: z.record(z.unknown()),
  riskTier: z.enum(["T0", "T1", "T2", "T3"]).optional(),
  permissionCode: z.string().nullable().optional(),
  isHumanOnly: z.boolean().optional(),
});

export interface LlmToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export const LlmToolCallSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  arguments: z.record(z.unknown()),
});

// =============================================================
// USAGE & TOKEN ACCOUNTING
// =============================================================

export interface LlmUsage {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  reasoningTokens?: number | null;
  cachedTokens?: number | null;
  estimatedSpendPaise?: bigint | null;
}

export const LlmUsageSchema = z.object({
  promptTokens: z.number().int().nonnegative().nullable(),
  completionTokens: z.number().int().nonnegative().nullable(),
  totalTokens: z.number().int().nonnegative().nullable(),
  reasoningTokens: z.number().int().nonnegative().nullable().optional(),
  cachedTokens: z.number().int().nonnegative().nullable().optional(),
});

// =============================================================
// REQUEST & RESPONSE CONTRACTS
// =============================================================

export interface TenantContext {
  universityId: string;
  agentRunId?: string;
  actorUserId?: string;
  actorMembershipId?: string;
}

export interface LlmRequest {
  slot: ModelSlot;
  messages: LlmMessage[];
  tools?: LlmToolDeclaration[];
  temperature?: number;
  maxTokens?: number;
  systemInstruction?: string;
  responseSchema?: z.ZodType<any>;
  correlationId?: string;
  tenantContext?: TenantContext;
}

export const LlmRequestSchema = z.object({
  slot: z.enum(["FAST", "REASONING"]),
  messages: z.array(LlmMessageSchema).min(1),
  tools: z.array(LlmToolDeclarationSchema).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().positive().optional(),
  systemInstruction: z.string().optional(),
  correlationId: z.string().optional(),
  tenantContext: z
    .object({
      universityId: z.string().uuid(),
      agentRunId: z.string().uuid().optional(),
      actorUserId: z.string().uuid().optional(),
      actorMembershipId: z.string().uuid().optional(),
    })
    .optional(),
});

export interface LlmResponse {
  provider: ProviderId;
  modelName: string;
  modelSlot: ModelSlot;
  text: string;
  toolCalls: LlmToolCall[];
  finishReason: string;
  usage: LlmUsage;
  publicSummary?: string;
  structuredData?: unknown;
  attempts: number;
  latencyMs: number;
  metrics?: LlmProviderMetrics;
}

export interface LlmProviderMetrics {
  queueWaitMs?: number | null;
  modelSwitchMs?: number | null;
  modelLoadMs?: number | null;
  promptEvalMs?: number | null;
  generationMs?: number | null;
  tokensPerSecond?: number | null;
}

export interface LlmGenerationOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  maxRetries?: number;
  fetchFn?: typeof fetch;
}

