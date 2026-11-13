import { z } from "zod";
import { RiskTier, MemoryScope } from "@eventflow/db";
import { type ToolDefinition, toolRegistry } from "../../core/tool-registry";
import type { SessionPrincipal } from "../../core/identity.resolver";
import { memoryService, MemoryService } from "../../modules/13-agent/memory.service";
import { MemoryNotFoundError, MemoryAccessDeniedError } from "../../modules/13-agent/memory.service";
import { normalizeMemoryKey } from "../../modules/13-agent/memory.schemas";

// =============================================================
// 1. REMEMBER_FACT TOOL SCHEMAS & CONTRACTS
// =============================================================

export const RememberFactInputSchema = z.object({
  memoryKey: z
    .string()
    .trim()
    .min(1, "memoryKey cannot be empty")
    .max(255, "memoryKey cannot exceed 255 characters")
    .describe(
      "Stable identifier for the preference or fact (e.g. 'preferred_workshop_time', 'dietary_preference')",
    ),
  memoryValue: z
    .string()
    .trim()
    .min(1, "memoryValue cannot be empty")
    .max(10000, "memoryValue cannot exceed 10000 characters")
    .describe("The personal fact or preference to remember"),
  expiresAt: z
    .string()
    .datetime({ message: "expiresAt must be a valid ISO-8601 datetime string" })
    .optional()
    .describe("Optional expiration timestamp for temporary preferences"),
  sourceMessageId: z
    .string()
    .uuid({ message: "sourceMessageId must be a valid UUID" })
    .optional()
    .describe("Optional conversation message UUID acting as provenance source"),
});

export type RememberFactInput = z.infer<typeof RememberFactInputSchema>;

export interface RememberFactOutput {
  success: boolean;
  operation: "created" | "updated";
  scope: "USER";
  memoryId: string;
  memoryKey: string;
  message: string;
}

export const RememberFactOutputSchema = z.object({
  success: z.boolean(),
  operation: z.enum(["created", "updated"]),
  scope: z.literal("USER"),
  memoryId: z.string().uuid(),
  memoryKey: z.string(),
  message: z.string(),
});

// =============================================================
// 2. FORGET_FACT TOOL SCHEMAS & CONTRACTS
// =============================================================

export const ForgetFactInputSchema = z
  .object({
    memoryId: z
      .string()
      .uuid({ message: "memoryId must be a valid UUID" })
      .optional()
      .describe("Exact UUID of the personal memory record to forget"),
    memoryKey: z
      .string()
      .trim()
      .min(1, "memoryKey cannot be empty")
      .max(255, "memoryKey cannot exceed 255 characters")
      .optional()
      .describe("Key of the personal preference to forget (e.g. 'preferred_workshop_time')"),
  })
  .refine((data) => Boolean(data.memoryId || data.memoryKey), {
    message: "Either memoryId or memoryKey must be provided to identify the memory to forget.",
    path: ["memoryKey"],
  });

export type ForgetFactInput = z.infer<typeof ForgetFactInputSchema>;

export interface ForgetFactOutput {
  success: boolean;
  operation: "deleted" | "not_found" | "ambiguous" | "scope_denied";
  scope: "USER";
  memoryId?: string;
  message: string;
}

export const ForgetFactOutputSchema = z.object({
  success: z.boolean(),
  operation: z.enum(["deleted", "not_found", "ambiguous", "scope_denied"]),
  scope: z.literal("USER"),
  memoryId: z.string().uuid().optional(),
  message: z.string(),
});

// =============================================================
// 3. TOOL DEFINITIONS (T1, SELF-SCOPE, RULE D3/D4 COMPLIANT)
// =============================================================

/**
 * remember_fact Tool Definition (Prompt 46)
 * Risk Tier: T1 (reversible draft / personal preference)
 * Self-Scope: true (operates on caller's own membership)
 * Module: 13 (Agent & Infrastructure)
 */
export const rememberFactTool: ToolDefinition<RememberFactInput, RememberFactOutput> = {
  name: "remember_fact",
  specialist: "admin", // Module 13 owner in SpecialistRegistry
  description:
    "Stores or updates an explicitly requested personal memory belonging only to the authenticated user's active university membership. Operates strictly in USER scope.",
  zodInputSchema: RememberFactInputSchema,
  permissionCode: "user.memory.manage",
  riskTier: RiskTier.T1,
  isSelfService: true,
  isHumanOnly: false,

  scopeResolver: (_input, principal) => ({
    targetUniversityId: principal.universityId,
    targetEntityUserId: principal.userId,
    targetEntityMembershipId: principal.membershipId,
  }),

  execute: async (
    principal: SessionPrincipal,
    input: RememberFactInput,
  ): Promise<RememberFactOutput> => {
    // 1. Check if user already has an active record for this normalized key to deterministically classify created vs updated
    const normalizedKey = normalizeMemoryKey(input.memoryKey);
    const existingList = await memoryService.list(principal, {
      scope: MemoryScope.USER,
      memoryKey: normalizedKey,
      limit: 1,
    });
    const hadExisting = existingList.length > 0;

    // 2. Strictly enforce USER scope (Section 4)
    // Client cannot override scope to EVENT or TENANT
    const saved = await memoryService.save(principal, {
      scope: MemoryScope.USER,
      agentType: "admin",
      memoryKey: input.memoryKey,
      memoryValue: input.memoryValue,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      source: input.sourceMessageId
        ? {
            sourceType: "CONVERSATION_MESSAGE",
            sourceId: input.sourceMessageId,
          }
        : null,
    });

    const isCreated = !hadExisting;

    return {
      success: true,
      operation: isCreated ? "created" : "updated",
      scope: "USER",
      memoryId: saved.id,
      memoryKey: saved.memoryKey,
      message: `Your personal preference for '${saved.memoryKey}' has been ${isCreated ? "saved" : "updated"}.`,
    };
  },
};

/**
 * forget_fact Tool Definition (Prompt 46)
 * Risk Tier: T1 (reversible deletion of personal preference)
 * Self-Scope: true (operates on caller's own membership)
 * Module: 13 (Agent & Infrastructure)
 */
export const forgetFactTool: ToolDefinition<ForgetFactInput, ForgetFactOutput> = {
  name: "forget_fact",
  specialist: "admin", // Module 13 owner in SpecialistRegistry
  description:
    "Deletes one specifically identified personal memory owned by the authenticated user's active university membership. Operates strictly in USER scope.",
  zodInputSchema: ForgetFactInputSchema,
  permissionCode: "user.memory.manage",
  riskTier: RiskTier.T1,
  isSelfService: true,
  isHumanOnly: false,

  scopeResolver: (_input, principal) => ({
    targetUniversityId: principal.universityId,
    targetEntityUserId: principal.userId,
    targetEntityMembershipId: principal.membershipId,
  }),

  execute: async (
    principal: SessionPrincipal,
    input: ForgetFactInput,
  ): Promise<ForgetFactOutput> => {
    let targetMemoryId = input.memoryId;

    // A. If key was provided without ID, find unambiguous matching USER memory
    if (!targetMemoryId && input.memoryKey) {
      const normalizedKey = normalizeMemoryKey(input.memoryKey);
      const candidates = await memoryService.list(principal, {
        scope: MemoryScope.USER,
        memoryKey: normalizedKey,
        limit: 5,
      });

      if (candidates.length === 0) {
        return {
          success: false,
          operation: "not_found",
          scope: "USER",
          message: `No saved personal memory found matching '${input.memoryKey}'.`,
        };
      }

      if (candidates.length > 1) {
        return {
          success: false,
          operation: "ambiguous",
          scope: "USER",
          message: `Multiple memories matched '${input.memoryKey}'. Please specify the exact memory ID to delete.`,
        };
      }

      const firstCandidate = candidates[0];
      if (!firstCandidate) {
        return {
          success: false,
          operation: "not_found",
          scope: "USER",
          message: `No saved personal memory found matching '${input.memoryKey}'.`,
        };
      }

      targetMemoryId = firstCandidate.id;
    }

    if (!targetMemoryId) {
      return {
        success: false,
        operation: "not_found",
        scope: "USER",
        message: "No memory identifier could be resolved.",
      };
    }

    // B. Security Boundary: Verify target memory is strictly USER scope before deleting
    // forget_fact must NEVER delete EVENT or TENANT memories (Section 9 & 10)
    const existing = await memoryService.get(principal, targetMemoryId);
    if (!existing) {
      return {
        success: false,
        operation: "not_found",
        scope: "USER",
        message: "No accessible personal memory found with the specified identifier.",
      };
    }

    if (existing.scope !== MemoryScope.USER) {
      return {
        success: false,
        operation: "scope_denied",
        scope: "USER",
        message: "The forget_fact tool can only delete personal USER-scoped memories. It cannot delete EVENT or TENANT records.",
      };
    }

    // C. Execute deletion via MemoryService
    try {
      await memoryService.remove(principal, targetMemoryId);
      return {
        success: true,
        operation: "deleted",
        scope: "USER",
        memoryId: targetMemoryId,
        message: "Your personal memory has been removed.",
      };
    } catch (err: any) {
      if (err instanceof MemoryNotFoundError || err instanceof MemoryAccessDeniedError) {
        return {
          success: false,
          operation: "not_found",
          scope: "USER",
          message: "No accessible personal memory found with the specified identifier.",
        };
      }
      throw err;
    }
  },
};

// =============================================================
// 4. REGISTRATION HELPER
// =============================================================

export function registerMemoryTools(registry = toolRegistry): void {
  if (!registry.has(rememberFactTool.name)) {
    registry.register(rememberFactTool);
  }
  if (!registry.has(forgetFactTool.name)) {
    registry.register(forgetFactTool);
  }
}

// Auto-register with default ToolRegistry singleton
registerMemoryTools(toolRegistry);
