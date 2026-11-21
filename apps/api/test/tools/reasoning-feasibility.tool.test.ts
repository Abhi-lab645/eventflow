import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AccountStatus,
  CommonStatus,
  MembershipStatus,
  RiskTier,
  VenueType,
  prisma,
} from "@eventflow/db";
import { SessionPrincipalImpl, type SessionPrincipal } from "../../src/core/identity.resolver";
import { toolRegistry } from "../../src/core/tool-registry";
import { PolicyDenialError } from "../../src/core/policy-engine";
import {
  analyzeDateAndVenueFeasibilityTool,
  FeasibilityToolInputSchema,
} from "../../src/specialists/tools/reasoning-feasibility.tool";

describe("reasoning-feasibility.tool (Prompt 62)", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  let univA: { id: string; timezone: string };
  let campusA: { id: string; name: string; code: string };
  let deptA: { id: string; name: string; code: string };
  let venueA: { id: string; name: string; code: string };

  let organizerUser: { id: string; email: string };
  let organizerPrincipal: SessionPrincipal;

  let unauthorizedUser: { id: string; email: string };
  let unauthorizedPrincipal: SessionPrincipal;

  const ids = {
    users: [] as string[],
    memberships: [] as string[],
    sessions: [] as string[],
    venues: [] as string[],
  };

  beforeAll(async () => {
    univA = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
      select: { id: true, timezone: true },
    });

    const c = await prisma.campus.findFirstOrThrow({
      where: { universityId: univA.id, code: "IITB-MAIN" },
      select: { id: true, name: true, code: true },
    });
    campusA = { id: c.id, name: c.name, code: c.code };

    const d = await prisma.department.findFirstOrThrow({
      where: { universityId: univA.id, code: "CSE" },
      select: { id: true, name: true, code: true },
    });
    deptA = { id: d.id, name: d.name, code: d.code };

    const v = await prisma.venue.create({
      data: {
        universityId: univA.id,
        campusId: campusA.id,
        name: `Tool Hall ${suffix}`,
        code: `TH-${suffix}`,
        venueType: VenueType.AUDITORIUM,
        capacity: 400,
        isBookable: true,
        status: CommonStatus.ACTIVE,
      },
    });
    venueA = { id: v.id, name: v.name, code: v.code };
    ids.venues.push(v.id);

    // 1. Authorized Organizer Principal (has event.read and venue.read)
    organizerUser = await prisma.user.create({
      data: {
        email: `tool.feas.org.${suffix}@iitb.ac.in`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Tool Organizer ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    ids.users.push(organizerUser.id);

    const memOrg = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: organizerUser.id,
        membershipNumber: `TOOL-ORG-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        joinedAt: new Date(),
      },
    });
    ids.memberships.push(memOrg.id);

    const orgRole = await prisma.role.findFirstOrThrow({
      where: { universityId: univA.id, code: "ORGANIZER" },
    });
    await prisma.membershipRole.create({
      data: {
        universityMembershipId: memOrg.id,
        roleId: orgRole.id,
      },
    });

    const sessOrg = await prisma.userSession.create({
      data: {
        userId: organizerUser.id,
        activeMembershipId: memOrg.id,
        sessionTokenHash: crypto.createHash("sha256").update(`token-tool-org-${suffix}`).digest("hex"),
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    ids.sessions.push(sessOrg.id);

    organizerPrincipal = new SessionPrincipalImpl({
      userId: organizerUser.id,
      sessionId: sessOrg.id,
      membershipId: memOrg.id,
      universityId: univA.id,
      universitySlug: "iit-bengaluru",
      email: organizerUser.email,
      fullName: `Tool Organizer ${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptA.id,
      roles: ["ORGANIZER"],
      permissions: ["event.read", "event.create", "venue.read", "directory.read"],
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    // 2. Unauthorized Principal (no event.read permission)
    unauthorizedUser = await prisma.user.create({
      data: {
        email: `tool.feas.unauth.${suffix}@iitb.ac.in`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Tool Unauthorized ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    ids.users.push(unauthorizedUser.id);

    const memUnauth = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: unauthorizedUser.id,
        membershipNumber: `TOOL-UNAUTH-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        joinedAt: new Date(),
      },
    });
    ids.memberships.push(memUnauth.id);

    const sessUnauth = await prisma.userSession.create({
      data: {
        userId: unauthorizedUser.id,
        activeMembershipId: memUnauth.id,
        sessionTokenHash: crypto.createHash("sha256").update(`token-tool-unauth-${suffix}`).digest("hex"),
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    ids.sessions.push(sessUnauth.id);

    unauthorizedPrincipal = new SessionPrincipalImpl({
      userId: unauthorizedUser.id,
      sessionId: sessUnauth.id,
      membershipId: memUnauth.id,
      universityId: univA.id,
      universitySlug: "iit-bengaluru",
      email: unauthorizedUser.email,
      fullName: `Tool Unauthorized ${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: null,
      departmentId: null,
      roles: ["STUDENT"],
      permissions: [], // zero permissions
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });
  });

  afterAll(async () => {
    if (ids.venues.length) await prisma.venue.deleteMany({ where: { id: { in: ids.venues } } });
    if (ids.sessions.length) await prisma.userSession.deleteMany({ where: { id: { in: ids.sessions } } });
    if (ids.memberships.length) await prisma.universityMembership.deleteMany({ where: { id: { in: ids.memberships } } });
    if (ids.users.length) await prisma.user.deleteMany({ where: { id: { in: ids.users } } });
  });

  // =============================================================
  // 1. TOOL REGISTRY CONTRACT
  // =============================================================

  it("is registered in ToolRegistry with canonical T0 metadata and planner specialist", () => {
    const tool = toolRegistry.get("analyze_date_and_venue_feasibility");
    expect(tool).toBeDefined();
    expect(tool!.name).toBe("analyze_date_and_venue_feasibility");
    expect(tool!.specialist).toBe("planner");
    expect(tool!.riskTier).toBe(RiskTier.T0);
    expect(tool!.permissionCode).toBe("event.read");
  });

  // =============================================================
  // 2. INPUT VALIDATION SCHEMA
  // =============================================================

  it("validates well-formed input and rejects invalid search horizons", () => {
    const valid = FeasibilityToolInputSchema.parse({
      searchStartDate: "2026-11-20",
      searchEndDate: "2026-11-25",
      expectedParticipants: 250,
      durationDays: 2,
    });
    expect(valid.expectedParticipants).toBe(250);
    expect(valid.durationDays).toBe(2);

    expect(() =>
      FeasibilityToolInputSchema.parse({
        searchStartDate: "2026-11-25",
        searchEndDate: "2026-11-20",
        expectedParticipants: 250,
      }),
    ).toThrow();
  });

  // =============================================================
  // 3. ENTITY RESOLUTION INTEGRATION
  // =============================================================

  it("resolves campus, department and preferredVenue entity references via EntityResolver", async () => {
    const tool = analyzeDateAndVenueFeasibilityTool;
    expect(tool.resolveInput).toBeDefined();

    const resolved = await tool.resolveInput!(organizerPrincipal, {
      searchStartDate: "2026-11-20",
      searchEndDate: "2026-11-22",
      expectedParticipants: 200,
      campus: { kind: "code", code: campusA.code },
      department: { kind: "code", code: deptA.code },
      preferredVenue: { kind: "name", name: venueA.name },
    });

    expect(resolved.campusId).toBe(campusA.id);
    expect(resolved.departmentId).toBe(deptA.id);
    expect(resolved.preferredVenueId).toBe(venueA.id);
  });

  // =============================================================
  // 4. EXECUTION & PERMISSION ENFORCEMENT
  // =============================================================

  it("executes successfully for authorized caller and returns compact structured matrix", async () => {
    const result = await toolRegistry.execute({
      name: "analyze_date_and_venue_feasibility",
      principal: organizerPrincipal,
      input: {
        searchStartDate: "2026-11-20",
        searchEndDate: "2026-11-21",
        expectedParticipants: 200,
        preferredVenueId: venueA.id,
      },
    });

    expect(result.status).toBe("SUCCESS");
    if (result.status !== "SUCCESS") throw new Error("Expected tool execution to succeed");
    expect(result.data).toBeDefined();
    const matrix = result.data as any;
    expect(matrix.analysisType).toBe("DATE_AND_VENUE_FEASIBILITY");
    expect(matrix.timezone).toBe("Asia/Kolkata");
    expect(matrix.options.length).toBeGreaterThan(0);
    expect(matrix.options[0].venue.id).toBe(venueA.id);
  });

  it("denies execution when caller lacks event.read permission", async () => {
    await expect(
      toolRegistry.execute({
        name: "analyze_date_and_venue_feasibility",
        principal: unauthorizedPrincipal,
        input: {
          searchStartDate: "2026-11-20",
          searchEndDate: "2026-11-21",
          expectedParticipants: 200,
        },
      }),
    ).rejects.toThrow(PolicyDenialError);
  });
});
