import { z } from "zod";
import type { ToolDefinition } from "../core/tool-registry";
import type { LlmToolDeclaration } from "../core/llm/types";

// =============================================================
// SPECIALIST IDENTIFIERS & ENUMS
// =============================================================

export type SpecialistId =
  | "planner"
  | "governance"
  | "work"
  | "finance"
  | "logistics"
  | "audience"
  | "liveops"
  | "postevent"
  | "admin";

export const SpecialistIdEnum = {
  PLANNER: "planner",
  GOVERNANCE: "governance",
  WORK: "work",
  FINANCE: "finance",
  LOGISTICS: "logistics",
  AUDIENCE: "audience",
  LIVEOPS: "liveops",
  POSTEVENT: "postevent",
  ADMIN: "admin",
} as const;

export const SpecialistIdSchema = z.enum([
  "planner",
  "governance",
  "work",
  "finance",
  "logistics",
  "audience",
  "liveops",
  "postevent",
  "admin",
]);

// =============================================================
// SPECIALIST CONFIGURATION CONTRACTS
// =============================================================

export interface SpecialistConfig {
  /**
   * Unique, stable specialist identifier.
   */
  readonly id: SpecialistId;

  /**
   * Human-readable specialist title.
   */
  readonly name: string;

  /**
   * Domain description explaining responsibilities.
   */
  readonly description: string;

  /**
   * Module numbers owned by this specialist (e.g. ['03'], ['08', '09']).
   */
  readonly modules: readonly string[];

  /**
   * Domain-specific system instructions (appended to shared foundation).
   */
  readonly systemInstructions: string;

  /**
   * Declared catalog of tool names owned by this specialist.
   */
  readonly toolNames: readonly string[];

  /**
   * Configuration and prompt version.
   */
  readonly version?: string;

  /**
   * High-level capability tags for lightweight intent matching.
   */
  readonly capabilityTags?: readonly string[];
}

export const SpecialistConfigSchema = z.object({
  id: SpecialistIdSchema,
  name: z.string().min(1),
  description: z.string().min(1),
  modules: z.array(z.string()).min(1),
  systemInstructions: z.string().min(1),
  toolNames: z.array(z.string()),
  version: z.string().optional(),
  capabilityTags: z.array(z.string()).optional(),
});

// =============================================================
// SPECIALIST SUMMARY (FOR INTENT ROUTER — PROMPT 44)
// =============================================================

export interface SpecialistSummary {
  readonly id: SpecialistId;
  readonly name: string;
  readonly description: string;
  readonly modules: readonly string[];
  readonly capabilityTags: readonly string[];
  readonly toolCount: number;
}

// =============================================================
// RESOLVED TOOLS & DECLARATIONS
// =============================================================

export interface ResolvedSpecialistTools {
  readonly specialistId: SpecialistId;
  readonly effectiveTools: ToolDefinition<any, any>[];
  readonly missingPlannedTools: readonly string[];
  readonly providerDeclarations: LlmToolDeclaration[];
}

