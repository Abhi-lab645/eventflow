import { z } from "zod";
import { MemoryScope } from "@eventflow/db";

/**
 * Normalizes a memory key into a safe, deterministic identifier:
 * - Trims whitespace
 * - Converts to lower case
 * - Replaces hyphens and spaces with underscores
 * - Restricts to alphanumeric characters and underscores
 */
export function normalizeMemoryKey(key: string): string {
  if (!key || typeof key !== "string") {
    return "";
  }
  return key
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 255);
}

export const MemoryScopeSchema = z.nativeEnum(MemoryScope);

export const MemorySourceInputSchema = z.object({
  sourceType: z.string().trim().min(1, "sourceType cannot be empty").max(100),
  sourceId: z.string().trim().max(255).nullable().optional(),
});

export const SaveMemoryInputSchema = z
  .object({
    scope: MemoryScopeSchema,
    agentType: z.string().trim().min(1, "agentType cannot be empty").max(100),
    memoryKey: z
      .string()
      .trim()
      .min(1, "memoryKey cannot be empty")
      .max(255)
      .transform(normalizeMemoryKey),
    memoryValue: z
      .string()
      .trim()
      .min(1, "memoryValue cannot be empty")
      .max(10000, "memoryValue exceeds maximum length of 10000 characters"),
    eventId: z.string().uuid("Invalid eventId format").nullable().optional(),
    confidenceScore: z
      .number()
      .min(0, "confidenceScore must be >= 0")
      .max(1, "confidenceScore must be <= 1")
      .refine((val) => !isNaN(val) && isFinite(val), "confidenceScore must be a finite number")
      .nullable()
      .optional(),
    expiresAt: z.coerce
      .date()
      .refine(
        (date) => date.getTime() > Date.now(),
        "expiresAt must be a valid future timestamp",
      )
      .nullable()
      .optional(),
    source: MemorySourceInputSchema.nullable().optional(),
  })
  .refine(
    (data) => {
      // EVENT scope requires an eventId
      if (data.scope === MemoryScope.EVENT && !data.eventId) {
        return false;
      }
      return true;
    },
    {
      message: "eventId is required when scope is EVENT",
      path: ["eventId"],
    },
  )
  .refine(
    (data) => {
      // USER and TENANT scopes must not have an eventId
      if ((data.scope === MemoryScope.USER || data.scope === MemoryScope.TENANT) && data.eventId) {
        return false;
      }
      return true;
    },
    {
      message: "eventId must not be provided for USER or TENANT scope",
      path: ["eventId"],
    },
  );

export const UpdateMemoryInputSchema = z.object({
  memoryValue: z
    .string()
    .trim()
    .min(1, "memoryValue cannot be empty")
    .max(10000, "memoryValue exceeds maximum length of 10000 characters")
    .optional(),
  confidenceScore: z
    .number()
    .min(0, "confidenceScore must be >= 0")
    .max(1, "confidenceScore must be <= 1")
    .refine((val) => !isNaN(val) && isFinite(val), "confidenceScore must be a finite number")
    .nullable()
    .optional(),
  expiresAt: z.coerce
    .date()
    .refine(
      (date) => date.getTime() > Date.now(),
      "expiresAt must be a valid future timestamp",
    )
    .nullable()
    .optional(),
  source: MemorySourceInputSchema.nullable().optional(),
});

export const MemoryQueryFilterSchema = z.object({
  scope: MemoryScopeSchema.optional(),
  agentType: z.string().trim().max(100).optional(),
  memoryKey: z.string().trim().max(255).optional(),
  eventId: z.string().uuid("Invalid eventId format").optional(),
  search: z.string().trim().max(200).optional(),
  includeExpired: z.boolean().default(false).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
  offset: z.coerce.number().int().min(0).default(0).optional(),
});

