import { z } from "zod";
import { EventType, RiskTier } from "@eventflow/db";
import { type ToolDefinition, toolRegistry, type ToolRegistry } from "../../core/tool-registry";
import type { SessionPrincipal } from "../../core/identity.resolver";
import {
  EntityReferenceSchema,
  EntityResolver,
  requireResolved,
  type EntityReference,
  type EntityType,
  type ResolutionPurpose,
} from "../../core/entity-resolver";
import {
  HistoricalEventBenchmarkService,
  HistoricalBenchmarksInputSchema,
  type HistoricalBenchmarksInput,
  type HistoricalBenchmarksDto,
} from "../../modules/03-events/benchmarks.service";

// =============================================================
// TOOL INPUT SCHEMA
// =============================================================

export const BenchmarkToolInputSchema = z
  .object({
    categoryId: z.string().uuid().optional(),
    category: EntityReferenceSchema.optional(),
    categoryName: z.string().trim().min(1).max(100).optional(),
    departmentId: z.string().uuid().optional(),
    department: EntityReferenceSchema.optional(),
    campusId: z.string().uuid().optional(),
    campus: EntityReferenceSchema.optional(),
    clubId: z.string().uuid().optional(),
    club: EntityReferenceSchema.optional(),
    eventType: z.nativeEnum(EventType).optional(),
    lookbackMonths: z.number().int().min(1).max(120).default(24),
    searchStartDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "searchStartDate must be in YYYY-MM-DD format")
      .optional(),
    searchEndDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "searchEndDate must be in YYYY-MM-DD format")
      .optional(),
    expectedParticipants: z.number().int().positive("expectedParticipants must be a positive integer").optional(),
    maxHistoricalEvents: z.number().int().min(1).max(50).default(20),
    allowFallbackBroaderCohort: z.boolean().default(false),
  })
  .strict()
  .refine(
    (data) => {
      if (data.searchStartDate && data.searchEndDate) {
        return data.searchStartDate <= data.searchEndDate;
      }
      return true;
    },
    { message: "searchStartDate must be before or equal to searchEndDate." },
  );

export type BenchmarkToolInput = z.input<typeof BenchmarkToolInputSchema>;

const idReference = (id: string): EntityReference => ({ kind: "id", id });

async function resolveEntityId(
  principal: SessionPrincipal,
  entityType: EntityType,
  reference: EntityReference,
  purpose: ResolutionPurpose,
  qualifiers?: { campus?: EntityReference; department?: EntityReference },
): Promise<string> {
  const result = await EntityResolver.resolve(principal, {
    entityType,
    reference,
    purpose,
    qualifiers,
  });
  return requireResolved(result).id;
}

const tenantScope = (_input: unknown, principal: SessionPrincipal) => ({
  targetUniversityId: principal.universityId,
});

// =============================================================
// TOOL DEFINITION (T0 - COMPOSITE REASONING)
// =============================================================

export const getHistoricalEventBenchmarksTool: ToolDefinition<
  BenchmarkToolInput,
  HistoricalBenchmarksDto
> = {
  name: "get_historical_event_benchmarks",
  specialist: "planner",
  description:
    "Aggregates historical completed event benchmarks for planning: past event capacities, authoritative budget allocations and recorded spending, weighted attendance rates, and recurring operational challenges from post-event reports. Strictly read-only, factual, and tenant-safe.",
  zodInputSchema: BenchmarkToolInputSchema,
  canonicalInputSchema: HistoricalBenchmarksInputSchema,
  permissionCode: "event.read",
  riskTier: RiskTier.T0,
  scopeResolver: tenantScope,
  resolveInput: async (principal, input): Promise<HistoricalBenchmarksInput> => {
    let resolvedCampusId: string | undefined = input.campusId;
    if (input.campus) {
      resolvedCampusId = await resolveEntityId(principal, "CAMPUS", input.campus, "lookup");
    }

    let resolvedDepartmentId: string | undefined = input.departmentId;
    if (input.department) {
      resolvedDepartmentId = await resolveEntityId(
        principal,
        "DEPARTMENT",
        input.department,
        "lookup",
        resolvedCampusId ? { campus: idReference(resolvedCampusId) } : undefined,
      );
    }

    let resolvedClubId: string | undefined = input.clubId;
    if (input.club) {
      resolvedClubId = await resolveEntityId(principal, "CLUB", input.club, "club");
    }

    return {
      categoryId: input.categoryId,
      category: input.category,
      categoryName: input.categoryName,
      departmentId: resolvedDepartmentId,
      campusId: resolvedCampusId,
      clubId: resolvedClubId,
      eventType: input.eventType,
      lookbackMonths: input.lookbackMonths,
      searchStartDate: input.searchStartDate,
      searchEndDate: input.searchEndDate,
      expectedParticipants: input.expectedParticipants,
      maxHistoricalEvents: input.maxHistoricalEvents,
      allowFallbackBroaderCohort: input.allowFallbackBroaderCohort,
    };
  },
  execute: async (principal, input): Promise<HistoricalBenchmarksDto> => {
    return HistoricalEventBenchmarkService.getHistoricalBenchmarks(principal, input);
  },
};

// =============================================================
// REGISTRATION
// =============================================================

export function registerBenchmarkTools(registry: ToolRegistry = toolRegistry): void {
  if (!registry.has(getHistoricalEventBenchmarksTool.name)) {
    registry.register(getHistoricalEventBenchmarksTool);
  }
}

registerBenchmarkTools();
