import { z } from "zod";
import type { SessionPrincipal } from "./identity.resolver";
import type { ModelSlot, LlmMessage, LlmToolDeclaration } from "./llm/types";
import type { SpecialistId } from "../specialists/specialist.types";
import { CANONICAL_SPECIALIST_IDS } from "./intent-router.schemas";

// =============================================================
// CONTEXT BUILDER INPUT SCHEMAS & TYPES
// =============================================================

export const ContextBuilderInputSchema = z.object({
  conversationId: z.string().uuid("conversationId must be a valid UUID"),
  currentUserMessage: z
    .string()
    .trim()
    .min(1, "currentUserMessage cannot be empty")
    .max(10000, "currentUserMessage cannot exceed 10,000 characters"),
  specialistIds: z
    .array(z.enum(CANONICAL_SPECIALIST_IDS))
    .min(1, "At least one specialist ID is required")
    .max(2, "At most two specialist IDs can be active simultaneously"),
  modelSlot: z.enum(["FAST", "REASONING"]).default("REASONING"),
  selectedToolNames: z.array(z.string().min(1)).optional(),
  maxContextTokens: z.number().int().positive().optional(),
  correlationId: z.string().optional(),
});

export interface ContextBuilderInput {
  /**
   * Server-authenticated SessionPrincipal.
   * Authoritative identity; never derived from client input.
   */
  principal: SessionPrincipal;

  /**
   * Conversation thread UUID.
   */
  conversationId: string;

  /**
   * Current user message initiating the reasoning turn.
   */
  currentUserMessage: string;

  /**
   * 1-2 verified canonical specialist IDs selected by IntentRouter.
   */
  specialistIds: SpecialistId[];

  /**
   * Model slot being targeted (FAST or REASONING).
   * Defaults to REASONING.
   */
  modelSlot?: ModelSlot;

  /**
   * Optional scoped tool names selected by IntentRouter / SpecialistRegistry.
   */
  selectedToolNames?: string[];

  /**
   * Optional override for max context window tokens.
   */
  maxContextTokens?: number;

  /**
   * Optional injected clock instant for deterministic date/time & DST testing.
   */
  now?: Date;

  /**
   * Optional correlation ID for tracing.
   */
  correlationId?: string;
}

// =============================================================
// STRUCTURED CONTEXT DATA STRUCTURES
// =============================================================

export interface UniversityTimezoneContext {
  universityId: string;
  universityName: string;
  universityTimezone: string;
  currentIsoTimestamp: string;
  formattedDate: string;
  formattedTime: string;
  timezoneOffset: string;
}

export interface UserRoleAndClubContext {
  userId: string;
  fullName: string;
  membershipId: string;
  roles: string[];
  permissions: string[];
  clubs: Array<{
    clubId: string;
    clubName: string;
    role: string;
    category?: string | null;
  }>;
}

export interface ActiveEventSummaryContext {
  id: string;
  title: string;
  slug: string;
  status: string;
  visibility: string;
  startTime: string;
  endTime: string;
  timezone: string;
  maxCapacity?: number | null;
  categoryName?: string | null;
  clubName?: string | null;
  shortDescription?: string | null;
}

export interface MemoryContextItem {
  id: string;
  scope: "USER" | "EVENT" | "TENANT";
  memoryKey: string;
  memoryValue: string;
  confidenceScore?: number | null;
  agentType: string;
  updatedAt: string;
  relevanceScore: number;
}

export interface ConversationHistoryTurn {
  id: string;
  role: "user" | "assistant" | "tool";
  content: string;
  createdAt: string;
}

// =============================================================
// CONTEXT BUILDER OUTPUT CONTRACT
// =============================================================

export interface BuiltLlmContextMetadata {
  universityTimezone: string;
  formattedUniversityTime: string;
  contextTokenEstimate: number;
  maxContextTokens: number;
  availablePromptTokens: number;
  includedMemoryCount: number;
  omittedMemoryCount: number;
  includedHistoryMessageCount: number;
  truncatedHistory: boolean;
  hasActiveEvent: boolean;
  activeEventId: string | null;
  modelSlot: ModelSlot;
}

export interface BuiltLlmContext {
  /**
   * Normalized provider-neutral messages ready for LlmGateway / LLM execution.
   */
  messages: LlmMessage[];

  /**
   * Composed trusted system instruction.
   */
  systemInstruction: string;

  /**
   * Focused tool declarations approved for this turn.
   */
  toolDeclarations: LlmToolDeclaration[];

  /**
   * 1-2 selected specialist IDs.
   */
  selectedSpecialists: SpecialistId[];

  /**
   * Execution metadata, token accounting, and truncation telemetry.
   */
  metadata: BuiltLlmContextMetadata;
}

