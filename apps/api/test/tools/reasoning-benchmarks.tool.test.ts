import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AccountStatus,
  CommonStatus,
  EventStatus,
  EventType,
  EventVisibility,
  MembershipStatus,
  RiskTier,
  prisma,
} from "@eventflow/db";
import { SessionPrincipalImpl, type SessionPrincipal } from "../../src/core/identity.resolver";
import { toolRegistry } from "../../src/core/tool-registry";
import { PolicyDenialError } from "../../src/core/policy-engine";
import {
  getHistoricalEventBenchmarksTool,
  BenchmarkToolInputSchema,
} from "../../src/specialists/tools/reasoning-benchmarks.tool";

describe("reasoning-benchmarks.tool (Prompt 63)", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  let univA: { id: string; timezone: string };
  let campusA: { id: string; name: string; code: string };
  let deptA: { id: string; name: string; code: string };
  let catA: { id: string; name: string; code: string };

  let organizerUser: { id: string; email: string };
  let organizerPrincipal: SessionPrincipal;
  let unauthorizedUser: { id: string; email: string };
  let unauthorizedPrincipal: SessionPrincipal;

  const ids = {
    users: [] as string[],
    memberships: [] as string[],
    sessions: [] as string[],
    categories: [] as string[],
    events: [] as string[],
    budgets: [] as string[],
    metrics: [] as string[],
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

    const cat = await prisma.eventCategory.create({
      data: {
        universityId: univA.id,
        name: `Tool Benchmark Cat ${suffix}`,
        code: `TBC-${suffix}`,
      },
    });
    catA = { id: cat.id, name: cat.name, code: cat.code };
    ids.categories.push(cat.id);

    // 1. Authorized Organizer Principal (has event.read, budget.read)
    organizerUser = await prisma.user.create({
      data: {
        email: `tool.bench.org.${suffix}@iitb.ac.in`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Tool Bench Organizer ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    ids.users.push(organizerUser.id);

    const memOrg = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: organizerUser.id,
        membershipNumber: `TOOL-BORG-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        joinedAt: new Date(),
      },
    });
    ids.memberships.push(memOrg.id);

    // Create membership role grant for ORGANIZER so EntityResolver authorizes the caller
    const roleOrg = await prisma.role.findFirstOrThrow({
      where: { universityId: univA.id, code: "ORGANIZER" },
    });
    await prisma.membershipRole.create({
      data: {
        universityMembershipId: memOrg.id,
        roleId: roleOrg.id,
      },
    });

    const sessOrg = await prisma.userSession.create({
      data: {
        userId: organizerUser.id,
        activeMembershipId: memOrg.id,
        sessionTokenHash: crypto.createHash("sha256").update(`token-tool-borg-${suffix}`).digest("hex"),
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
      fullName: `Tool Bench Organizer ${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptA.id,
      roles: ["ORGANIZER"],
      permissions: ["event.read", "budget.read", "report.generate", "directory.read", "venue.read"],
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    // 2. Unauthorized Principal (no event.read permission)
    unauthorizedUser = await prisma.user.create({
      data: {
        email: `tool.bench.unauth.${suffix}@iitb.ac.in`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Tool Bench Unauthorized ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    ids.users.push(unauthorizedUser.id);

    const memUnauth = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: unauthorizedUser.id,
        membershipNumber: `TOOL-BUNAUTH-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        joinedAt: new Date(),
      },
    });
    ids.memberships.push(memUnauth.id);

    const sessUnauth = await prisma.userSession.create({
      data: {
        userId: unauthorizedUser.id,
        activeMembershipId: memUnauth.id,
        sessionTokenHash: crypto.createHash("sha256").update(`token-tool-bunauth-${suffix}`).digest("hex"),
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
      fullName: `Tool Bench Unauthorized ${suffix}`,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptA.id,
      roles: ["STUDENT"],
      permissions: ["directory.read"], // missing event.read
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    // 3. Seed 1 Completed Event in Category
    const ev = await prisma.event.create({
      data: {
        universityId: univA.id,
        campusId: campusA.id,
        departmentId: deptA.id,
        categoryId: catA.id,
        title: `Tool Bench Event ${suffix}`,
        slug: `tool-bench-ev-${suffix}`,
        eventType: EventType.IN_PERSON,
        visibility: EventVisibility.PUBLIC,
        status: EventStatus.COMPLETED,
        startTime: new Date("2025-09-01T09:00:00Z"),
        endTime: new Date("2025-09-02T18:00:00Z"),
        timezone: "Asia/Kolkata",
        maxCapacity: 200,
      },
    });
    ids.events.push(ev.id);

    const b = await prisma.budget.create({
      data: {
        universityId: univA.id,
        eventId: ev.id,
        totalAllocatedPaise: 5_000_000n,
        totalSpentPaise: 4_000_000n,
        currency: "INR",
        status: CommonStatus.ACTIVE,
      },
    });
    ids.budgets.push(b.id);
  });

  afterAll(async () => {
    if (ids.budgets.length) await prisma.budget.deleteMany({ where: { id: { in: ids.budgets } } });
    if (ids.events.length) await prisma.event.deleteMany({ where: { id: { in: ids.events } } });
    if (ids.categories.length) await prisma.eventCategory.deleteMany({ where: { id: { in: ids.categories } } });
    if (ids.sessions.length) await prisma.userSession.deleteMany({ where: { id: { in: ids.sessions } } });
    if (ids.memberships.length) await prisma.universityMembership.deleteMany({ where: { id: { in: ids.memberships } } });
    if (ids.users.length) await prisma.user.deleteMany({ where: { id: { in: ids.users } } });
  });

  // =============================================================
  // 1. TOOL REGISTRY CONTRACT
  // =============================================================

  it("is registered in ToolRegistry with canonical T0 metadata and planner specialist", () => {
    const tool = toolRegistry.get("get_historical_event_benchmarks");
    expect(tool).toBeDefined();
    expect(tool!.name).toBe("get_historical_event_benchmarks");
    expect(tool!.specialist).toBe("planner");
    expect(tool!.riskTier).toBe(RiskTier.T0);
    expect(tool!.permissionCode).toBe("event.read");
  });

  // =============================================================
  // 2. INPUT VALIDATION SCHEMA
  // =============================================================

  it("validates well-formed input and rejects invalid search date boundaries", () => {
    const valid = BenchmarkToolInputSchema.parse({
      lookbackMonths: 12,
      searchStartDate: "2025-01-01",
      searchEndDate: "2025-12-31",
      maxHistoricalEvents: 10,
    });
    expect(valid.lookbackMonths).toBe(12);
    expect(valid.maxHistoricalEvents).toBe(10);

    expect(() =>
      BenchmarkToolInputSchema.parse({
        searchStartDate: "2025-12-31",
        searchEndDate: "2025-01-01",
      }),
    ).toThrow();
  });

  // =============================================================
  // 3. ENTITY RESOLUTION INTEGRATION
  // =============================================================

  it("resolves campus and department entity references via EntityResolver", async () => {
    const tool = getHistoricalEventBenchmarksTool;
    expect(tool.resolveInput).toBeDefined();

    const resolved = await tool.resolveInput!(organizerPrincipal, {
      categoryName: catA.name,
      campus: { kind: "code", code: campusA.code },
      department: { kind: "code", code: deptA.code },
      lookbackMonths: 36,
    });

    expect(resolved.campusId).toBe(campusA.id);
    expect(resolved.departmentId).toBe(deptA.id);
    expect(resolved.categoryName).toBe(catA.name);
  });

  // =============================================================
  // 4. AUTHORIZED EXECUTION VIA TOOLREGISTRY
  // =============================================================

  it("executes successfully for authorized caller and returns compact structured benchmark matrix", async () => {
    const result = await toolRegistry.execute({
      name: "get_historical_event_benchmarks",
      principal: organizerPrincipal,
      input: {
        categoryId: catA.id,
        lookbackMonths: 36,
      },
    });

    expect(result.status).toBe("SUCCESS");
    if (result.status !== "SUCCESS") throw new Error("Expected SUCCESS status");
    const data = result.data as any;
    expect(data.analysisType).toBe("HISTORICAL_EVENT_BENCHMARKS");
    expect(data.cohort.sampleEventCount).toBe(1);
    expect(data.capacity.meanCapacity).toBe(200);
    expect(data.budget.status).toBe("COMPLETE");
    expect(data.budget.totalSpentPaise).toBe("4000000");
  });

  // =============================================================
  // 5. PERMISSION DENIAL
  // =============================================================

  it("denies execution when caller lacks event.read permission", async () => {
    await expect(
      toolRegistry.execute({
        name: "get_historical_event_benchmarks",
        principal: unauthorizedPrincipal,
        input: {
          categoryId: catA.id,
        },
      }),
    ).rejects.toThrow(PolicyDenialError);
  });
});
