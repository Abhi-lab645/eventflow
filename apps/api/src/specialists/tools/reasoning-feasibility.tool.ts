import { z } from "zod";
import { RiskTier, VenueType } from "@eventflow/db";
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
  EventFeasibilityService,
  AnalyzeFeasibilityInputSchema,
  DailyHoursSchema,
  CandidateDateRangeSchema,
  type AnalyzeFeasibilityInput,
  type FeasibilityMatrixDto,
} from "../../modules/03-events/feasibility.service";

// =============================================================
// TOOL INPUT SCHEMA & RESOLUTION
// =============================================================

export const FeasibilityToolInputSchema = z
  .object({
    searchStartDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "searchStartDate must be in YYYY-MM-DD format"),
    searchEndDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "searchEndDate must be in YYYY-MM-DD format"),
    durationDays: z.number().int().min(1).max(14).default(1),
    expectedParticipants: z.number().int().positive("expectedParticipants must be a positive integer"),
    campusId: z.string().uuid().optional(),
    campus: EntityReferenceSchema.optional(),
    departmentId: z.string().uuid().optional(),
    department: EntityReferenceSchema.optional(),
    preferredVenueType: z.nativeEnum(VenueType).optional(),
    preferredVenueId: z.string().uuid().optional(),
    preferredVenue: EntityReferenceSchema.optional(),
    preferredDailyHours: DailyHoursSchema.optional(),
    existingEventId: z.string().uuid().optional(),
    existingEvent: EntityReferenceSchema.optional(),
    candidateDateRanges: z.array(CandidateDateRangeSchema).max(30).optional(),
    maxOptions: z.number().int().min(1).max(10).default(5),
  })
  .strict()
  .refine((data) => data.searchStartDate <= data.searchEndDate, {
    message: "searchStartDate must be before or equal to searchEndDate.",
  });

export type FeasibilityToolInput = z.input<typeof FeasibilityToolInputSchema>;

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

export const analyzeDateAndVenueFeasibilityTool: ToolDefinition<
  FeasibilityToolInput,
  FeasibilityMatrixDto
> = {
  name: "analyze_date_and_venue_feasibility",
  specialist: "planner",
  description:
    "Deterministically analyzes event date and venue feasibility by cross-checking university academic calendar (exams, holidays), competing events, venue capacities, and confirmed/pending bookings. Returns a structured feasibility matrix with conflict warnings and transparent rankings. Strictly read-only.",
  zodInputSchema: FeasibilityToolInputSchema,
  canonicalInputSchema: AnalyzeFeasibilityInputSchema,
  permissionCode: "event.read",
  riskTier: RiskTier.T0,
  scopeResolver: tenantScope,
  resolveInput: async (principal, input): Promise<AnalyzeFeasibilityInput> => {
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

    let resolvedVenueId: string | undefined = input.preferredVenueId;
    if (input.preferredVenue) {
      resolvedVenueId = await resolveEntityId(
        principal,
        "VENUE",
        input.preferredVenue,
        "venue",
        resolvedCampusId ? { campus: idReference(resolvedCampusId) } : undefined,
      );
    }

    let resolvedExistingEventId: string | undefined = input.existingEventId;
    if (input.existingEvent) {
      if (input.existingEvent.kind === "id") {
        resolvedExistingEventId = input.existingEvent.id;
      }
    }

    return {
      searchStartDate: input.searchStartDate,
      searchEndDate: input.searchEndDate,
      durationDays: input.durationDays,
      expectedParticipants: input.expectedParticipants,
      campusId: resolvedCampusId,
      departmentId: resolvedDepartmentId,
      preferredVenueType: input.preferredVenueType,
      preferredVenueId: resolvedVenueId,
      preferredDailyHours: input.preferredDailyHours,
      existingEventId: resolvedExistingEventId,
      candidateDateRanges: input.candidateDateRanges,
      maxOptions: input.maxOptions,
    };
  },
  execute: async (principal, input): Promise<FeasibilityMatrixDto> => {
    return EventFeasibilityService.analyzeDateAndVenueFeasibility(principal, input);
  },
};

// =============================================================
// REGISTRATION
// =============================================================

export function registerFeasibilityTools(registry: ToolRegistry = toolRegistry): void {
  if (!registry.has(analyzeDateAndVenueFeasibilityTool.name)) {
    registry.register(analyzeDateAndVenueFeasibilityTool);
  }
}

registerFeasibilityTools();
