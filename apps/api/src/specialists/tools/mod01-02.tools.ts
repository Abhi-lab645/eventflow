import { z } from "zod";
import { RiskTier, type Prisma } from "@eventflow/db";
import { type ToolDefinition, toolRegistry, type ToolRegistry } from "../../core/tool-registry";
import type { SessionPrincipal } from "../../core/identity.resolver";
import { EntityReferenceSchema, EntityResolver, requireResolved, type EntityReference,
  type EntityType, type ResolutionPurpose } from "../../core/entity-resolver";
import {
  UniversityIdentityService,
  DirectorySearchInputSchema,
  AcademicCalendarQuerySchema,
  InviteUserInputSchema,
  type CallerIdentityDto,
  type ModelSafeCallerIdentityDto,
  type MembershipSummaryDto,
  type ActiveUniversityContextDto,
  type DirectorySearchResult,
  type AcademicCalendarResult,
  type InvitationResultDto,
} from "../../modules/01-identity/university.service";
import {
  OrganizationRoleService,
  OrganizationListInputSchema,
  AssignRoleInputSchema,
  type OrganizationPage,
  type ClubDto,
  type RoleAssignmentResult,
} from "../../modules/02-organization/organization.service";

const EmptyInputSchema = z.object({}).strict();
const SwitchInputSchema = z.object({ targetMembershipId: z.string().uuid().optional(),
  university: EntityReferenceSchema.optional() }).strict().refine((input) => Number(Boolean(input.targetMembershipId)) + Number(Boolean(input.university)) === 1);
const GetClubInputSchema = z.object({ clubId: z.string().uuid().optional(),
  club: EntityReferenceSchema.optional() }).strict().refine((input) => Number(Boolean(input.clubId)) + Number(Boolean(input.club)) === 1);
const DirectoryToolSchema = DirectorySearchInputSchema.innerType().extend({
  campus: EntityReferenceSchema.optional(), department: EntityReferenceSchema.optional(),
}).superRefine((input, ctx) => {
  if (!input.query && !input.campusId && !input.departmentId && !input.roleCode && !input.campus && !input.department) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "A query or authorized filter is required." });
  }
});
const ClubListToolSchema = OrganizationListInputSchema.extend({
  campus: EntityReferenceSchema.optional(), department: EntityReferenceSchema.optional(),
});
const InviteToolSchema = InviteUserInputSchema.omit({ roleId: true }).partial({ roleCode: true }).extend({
  role: EntityReferenceSchema.optional(),
}).refine((input) => Number(Boolean(input.roleCode)) + Number(Boolean(input.role)) === 1);
const AssignToolSchema = AssignRoleInputSchema.omit({ roleId: true }).partial({ targetMembershipId: true, roleCode: true }).extend({
  targetMembership: EntityReferenceSchema.optional(), role: EntityReferenceSchema.optional(),
}).refine((input) => Number(Boolean(input.targetMembershipId)) + Number(Boolean(input.targetMembership)) === 1 &&
  Number(Boolean(input.roleCode)) + Number(Boolean(input.role)) === 1);
const idReference = (id: string): EntityReference => ({ kind: "id", id });
async function resolveId(principal: SessionPrincipal, entityType: EntityType,
  reference: EntityReference, purpose: ResolutionPurpose,
  qualifiers?: { campus?: EntityReference; department?: EntityReference }) {
  return requireResolved(await EntityResolver.resolve(principal, { entityType, reference, purpose, qualifiers }));
}
const ownScope = (_input: unknown, principal: SessionPrincipal) => ({
  targetUniversityId: principal.universityId,
  targetEntityUserId: principal.userId,
  targetEntityMembershipId: principal.membershipId,
});
const tenantScope = (_input: unknown, principal: SessionPrincipal) => ({
  targetUniversityId: principal.universityId,
});

export const module01_02Tools: ToolDefinition[] = [
  {
    name: "whoami", specialist: "admin", description: "Show the verified caller's identity and active university membership in a model-safe projection.",
    zodInputSchema: EmptyInputSchema, riskTier: RiskTier.T0, isSelfService: true,
    scopeResolver: ownScope,
    execute: (principal): Promise<ModelSafeCallerIdentityDto> =>
      UniversityIdentityService.getModelSafeCallerIdentity(principal),
  },
  {
    name: "list_memberships", specialist: "admin", description: "List only the verified caller's university memberships.",
    zodInputSchema: EmptyInputSchema, riskTier: RiskTier.T0, isSelfService: true,
    scopeResolver: ownScope,
    execute: (principal): Promise<MembershipSummaryDto[]> => UniversityIdentityService.listMyMemberships(principal),
  },
  {
    name: "switch_university", specialist: "admin", description: "Atomically switch the authenticated session to one of the caller's active memberships. A fresh conversation is required afterward.",
    zodInputSchema: SwitchInputSchema, riskTier: RiskTier.T0, isSelfService: true,
    scopeResolver: ownScope,
    resolveInput: async (principal, input) => ({ targetMembershipId: (
      await resolveId(principal, "OWN_UNIVERSITY_MEMBERSHIP",
        input.university ?? idReference(input.targetMembershipId), "switch_university")
    ).id }),
    canonicalInputSchema: z.object({ targetMembershipId: z.string().uuid() }).strict(),
    execute: (principal, input): Promise<ActiveUniversityContextDto> =>
      UniversityIdentityService.switchActiveUniversity(principal, input.targetMembershipId),
  },
  {
    name: "find_people", specialist: "admin", description: "Search the active university directory with contact fields masked for AI output.",
    zodInputSchema: DirectoryToolSchema, canonicalInputSchema: DirectorySearchInputSchema,
    permissionCode: "directory.read", riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input) => {
      const { campus, department, ...filters } = input;
      const campusId = campus || input.campusId ? (await resolveId(principal, "CAMPUS",
        campus ?? idReference(input.campusId), "directory")).id : undefined;
      const departmentId = department || input.departmentId ? (await resolveId(principal, "DEPARTMENT",
        department ?? idReference(input.departmentId), "directory",
        campusId ? { campus: idReference(campusId) } : undefined)).id : undefined;
      return { ...filters, ...(campusId ? { campusId } : {}), ...(departmentId ? { departmentId } : {}) };
    },
    execute: async (principal, input): Promise<DirectorySearchResult> => {
      const result = await UniversityIdentityService.searchCampusDirectory(principal, input);
      // The service enforces pii.read for direct callers. AI observations and
      // durable ToolExecution output use a narrower, contact-free projection.
      return { ...result, items: result.items.map((item) => ({ ...item, email: null, phone: null })) };
    },
  },
  {
    name: "check_academic_calendar", specialist: "admin", description: "Read institutional academic calendar terms, semester milestones, exam schedules, and university holidays.",
    zodInputSchema: AcademicCalendarQuerySchema, riskTier: RiskTier.T0, isSelfService: true,
    scopeResolver: ownScope,
    execute: (principal, input): Promise<AcademicCalendarResult> =>
      UniversityIdentityService.getAcademicCalendarEvents(principal, input),
  },
  {
    name: "invite_user", specialist: "admin", description: "Prepare an invitation to the active university; requires human T2 confirmation. Delivery is queued, never claimed sent.",
    zodInputSchema: InviteToolSchema, canonicalInputSchema: InviteUserInputSchema,
    permissionCode: "user.invite", riskTier: RiskTier.T2,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input) => {
      const role = await resolveId(principal, "ROLE", input.role ?? { kind: "code", code: input.roleCode }, "invite_user");
      return { email: input.email, roleCode: role.metadata.code, roleId: role.id, expiresInDays: input.expiresInDays };
    },
    beforeConfirmation: (principal, input) => UniversityIdentityService.previewInvitation(principal, input),
    summaryBuilder: (input) => ({
      title: "Confirm university invitation",
      description: "Create an invitation and queue a delivery intent after confirmation.",
      details: { email: input.email, roleCode: input.roleCode, expiresInDays: input.expiresInDays },
    }),
    execute: (principal, input, tx: Prisma.TransactionClient | undefined, context): Promise<InvitationResultDto> => {
      if (!context?.confirmationId) throw new Error("A server-confirmed invitation is required.");
      return UniversityIdentityService.inviteUser(principal, input, { confirmationId: context.confirmationId, tx });
    },
  },
  {
    name: "assign_role", specialist: "admin", description: "Assign an authorized role to an active university membership after human T3 confirmation.",
    zodInputSchema: AssignToolSchema, canonicalInputSchema: AssignRoleInputSchema,
    permissionCode: "role.assign", riskTier: RiskTier.T3,
    scopeResolver: (input, principal) => ({
      targetUniversityId: principal.universityId,
      targetEntityMembershipId: input.targetMembershipId,
    }),
    resolveInput: async (principal, input) => {
      const membership = await resolveId(principal, "UNIVERSITY_MEMBERSHIP",
        input.targetMembership ?? idReference(input.targetMembershipId), "assign_role");
      const role = await resolveId(principal, "ROLE", input.role ?? { kind: "code", code: input.roleCode }, "assign_role");
      return { targetMembershipId: membership.id, roleCode: role.metadata.code, roleId: role.id, scope: input.scope };
    },
    beforeConfirmation: (principal, input) => OrganizationRoleService.previewRoleAssignment(principal, input),
    summaryBuilder: (input) => ({
      title: "Confirm role assignment",
      description: "Assign the requested role to the target membership.",
      details: { targetMembershipId: input.targetMembershipId, roleCode: input.roleCode, scope: input.scope },
      requiresApprovalFromRole: "role.assign",
    }),
    execute: (principal, input, tx: Prisma.TransactionClient | undefined, context): Promise<RoleAssignmentResult> => {
      if (!context?.confirmationId) throw new Error("A server-confirmed role assignment is required.");
      return OrganizationRoleService.assignRole(principal, input, { confirmationId: context.confirmationId, tx });
    },
  },
  {
    name: "list_clubs", specialist: "admin", description: "List active clubs within the caller's authorized university scope.",
    zodInputSchema: ClubListToolSchema, canonicalInputSchema: OrganizationListInputSchema,
    permissionCode: "club.read", riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input) => {
      const { campus, department, ...filters } = input;
      const campusId = campus || input.campusId ? (await resolveId(principal, "CAMPUS",
        campus ?? idReference(input.campusId), "club")).id : undefined;
      const departmentId = department || input.departmentId ? (await resolveId(principal, "DEPARTMENT",
        department ?? idReference(input.departmentId), "club",
        campusId ? { campus: idReference(campusId) } : undefined)).id : undefined;
      return { ...filters, ...(campusId ? { campusId } : {}), ...(departmentId ? { departmentId } : {}) };
    },
    execute: (principal, input): Promise<OrganizationPage<ClubDto>> =>
      OrganizationRoleService.listClubs(principal, input),
  },
  {
    name: "get_club", specialist: "admin", description: "Get details of one active club by name, slug, or ID in the caller's university.",
    zodInputSchema: GetClubInputSchema, canonicalInputSchema: z.object({ clubId: z.string().uuid() }).strict(),
    permissionCode: "club.read", riskTier: RiskTier.T0,
    scopeResolver: tenantScope,
    resolveInput: async (principal, input) => ({ clubId: (
      await resolveId(principal, "CLUB", input.club ?? idReference(input.clubId), "club")
    ).id }),
    execute: (principal, input): Promise<ClubDto> => OrganizationRoleService.getClub(principal, input.clubId),
  },
];

export function registerModule01_02Tools(registry: ToolRegistry = toolRegistry): void {
  for (const tool of module01_02Tools) {
    if (!registry.has(tool.name)) registry.register(tool);
  }
}

registerModule01_02Tools();
