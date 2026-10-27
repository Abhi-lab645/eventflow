import "dotenv/config";
import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  PrismaClient,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  ClubRole,
  EventStatus,
  EventType,
  EventVisibility,
  RiskTier,
} from "@eventflow/db";
import { toolRegistry } from "../../src/core/tool-registry";
import {
  registerModule03EventsTools,
} from "../../src/specialists/tools/mod03-events.tools";
import {
  SessionPrincipalImpl,
  type SessionPrincipal,
} from "../../src/core/identity.resolver";
import { AgentConfirmationService } from "../../src/core/confirmation.service";
import { PolicyDenialError } from "../../src/core/policy-engine";

describe("Prompt 64: Module 03 Event Management AI Tools Contract Testing", () => {
  const administrativePrisma = new PrismaClient({
    datasources: {
      db: {
        url:
          process.env.MIGRATION_DATABASE_URL ||
          process.env.DATABASE_URL ||
          "postgresql://postgres:password@localhost:5432/eventflow?schema=public",
      },
    },
  });

  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanup = {
    universities: [] as string[],
    campuses: [] as string[],
    departments: [] as string[],
    users: [] as string[],
    memberships: [] as string[],
    sessions: [] as string[],
    roles: [] as string[],
    clubs: [] as string[],
    categories: [] as string[],
    events: [] as string[],
    files: [] as string[],
    confirmations: [] as string[],
    conversations: [] as string[],
    runs: [] as string[],
  };

  let univA: any;
  let univB: any;
  let campusA: any;
  let deptA: any;
  let clubA: any;
  let categoryTechA: any;
  let categoryCulturalA: any;
  let categoryTechB: any;

  let organizerUser: any;
  let organizerMembershipA: any;
  let organizerPrincipal: SessionPrincipal;

  let studentUser: any;
  let studentMembershipA: any;
  let studentPrincipal: SessionPrincipal;

  let testConversation: any;
  let testAgentRun: any;

  let draftEventA: any;
  let approvedEventA: any;

  beforeAll(async () => {
    // 1. Fetch seed universities or create
    const iitb = await administrativePrisma.university.findUnique({
      where: { slug: "iit-bengaluru" },
    });
    if (iitb) {
      univA = iitb;
    } else {
      univA = await administrativePrisma.university.create({
        data: {
          name: `Univ A ${suffix}`,
          slug: `univ-a-${suffix}`,
          code: `UA-${suffix}`.slice(0, 20),
          timezone: "Asia/Kolkata",
        },
      });
      cleanup.universities.push(univA.id);
    }

    univB = await administrativePrisma.university.create({
      data: {
        name: `Univ B Isolation ${suffix}`,
        slug: `univ-b-${suffix}`,
        code: `UB-${suffix}`.slice(0, 20),
        timezone: "Asia/Kolkata",
      },
    });
    cleanup.universities.push(univB.id);

    // 2. Campuses & Departments
    const existingCampus = await administrativePrisma.campus.findFirst({
      where: { universityId: univA.id },
    });
    if (existingCampus) {
      campusA = existingCampus;
    } else {
      campusA = await administrativePrisma.campus.create({
        data: {
          universityId: univA.id,
          name: `Main Campus ${suffix}`,
          code: `CAMP-A-${suffix}`,
        },
      });
      cleanup.campuses.push(campusA.id);
    }

    const existingDept = await administrativePrisma.department.findFirst({
      where: { universityId: univA.id },
    });
    if (existingDept) {
      deptA = existingDept;
    } else {
      deptA = await administrativePrisma.department.create({
        data: {
          universityId: univA.id,
          campusId: campusA.id,
          name: `Computer Science ${suffix}`,
          code: `CSE-A-${suffix}`,
        },
      });
      cleanup.departments.push(deptA.id);
    }

    // 3. Categories
    categoryTechA = await administrativePrisma.eventCategory.create({
      data: {
        universityId: univA.id,
        name: `Technology ${suffix}`,
        code: `TECH-${suffix}`,
      },
    });
    cleanup.categories.push(categoryTechA.id);

    categoryCulturalA = await administrativePrisma.eventCategory.create({
      data: {
        universityId: univA.id,
        name: `Cultural Fest ${suffix}`,
        code: `CULT-${suffix}`,
      },
    });
    cleanup.categories.push(categoryCulturalA.id);

    categoryTechB = await administrativePrisma.eventCategory.create({
      data: {
        universityId: univB.id,
        name: `Technology Univ B ${suffix}`,
        code: `TECH-B-${suffix}`,
      },
    });
    cleanup.categories.push(categoryTechB.id);

    // 4. Club in Univ A
    clubA = await administrativePrisma.club.create({
      data: {
        universityId: univA.id,
        campusId: campusA.id,
        name: `Coding Club ${suffix}`,
        slug: `coding-club-${suffix}`,
        status: CommonStatus.ACTIVE,
      },
    });
    cleanup.clubs.push(clubA.id);

    // 5. Users & Memberships
    organizerUser = await administrativePrisma.user.create({
      data: {
        email: `organizer.${suffix}@univ-a.edu`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Organizer User ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    cleanup.users.push(organizerUser.id);

    organizerMembershipA = await administrativePrisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: organizerUser.id,
        membershipNumber: `ORG-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        campusId: campusA.id,
        departmentId: deptA.id,
        joinedAt: new Date(),
      },
    });
    cleanup.memberships.push(organizerMembershipA.id);

    // Link ORGANIZER role in DB
    const orgRole = await administrativePrisma.role.findFirstOrThrow({
      where: { universityId: univA.id, code: "ORGANIZER" },
    });
    await administrativePrisma.membershipRole.create({
      data: {
        universityMembershipId: organizerMembershipA.id,
        roleId: orgRole.id,
      },
    });

    await administrativePrisma.clubMembership.create({
      data: {
        clubId: clubA.id,
        universityMembershipId: organizerMembershipA.id,
        role: ClubRole.PRESIDENT,
        status: CommonStatus.ACTIVE,
      },
    });

    const orgSession = await administrativePrisma.userSession.create({
      data: {
        userId: organizerUser.id,
        activeMembershipId: organizerMembershipA.id,
        sessionTokenHash: crypto.createHash("sha256").update(`tok-org-${suffix}`).digest("hex"),
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    cleanup.sessions.push(orgSession.id);

    organizerPrincipal = new SessionPrincipalImpl({
      userId: organizerUser.id,
      sessionId: orgSession.id,
      membershipId: organizerMembershipA.id,
      universityId: univA.id,
      universitySlug: univA.slug,
      email: organizerUser.email,
      fullName: organizerUser.fullName,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptA.id,
      roles: ["ORGANIZER"],
      permissions: [
        "event.read",
        "event.create",
        "event.update",
        "event.publish",
        "event.cancel",
        "club.read",
        "directory.read",
      ],
      clubMemberships: [
        {
          id: `cm-${suffix}`,
          clubId: clubA.id,
          role: ClubRole.PRESIDENT,
          status: CommonStatus.ACTIVE,
        },
      ],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    studentUser = await administrativePrisma.user.create({
      data: {
        email: `student.${suffix}@univ-a.edu`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Student User ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    cleanup.users.push(studentUser.id);

    studentMembershipA = await administrativePrisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: studentUser.id,
        membershipNumber: `STU-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        campusId: campusA.id,
        departmentId: deptA.id,
        joinedAt: new Date(),
      },
    });
    cleanup.memberships.push(studentMembershipA.id);

    const stuRole = await administrativePrisma.role.findFirst({
      where: { universityId: univA.id, code: "STUDENT" },
    });
    if (stuRole) {
      await administrativePrisma.membershipRole.create({
        data: {
          universityMembershipId: studentMembershipA.id,
          roleId: stuRole.id,
        },
      });
    }

    const stuSession = await administrativePrisma.userSession.create({
      data: {
        userId: studentUser.id,
        activeMembershipId: studentMembershipA.id,
        sessionTokenHash: crypto.createHash("sha256").update(`tok-stu-${suffix}`).digest("hex"),
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    cleanup.sessions.push(stuSession.id);

    studentPrincipal = new SessionPrincipalImpl({
      userId: studentUser.id,
      sessionId: stuSession.id,
      membershipId: studentMembershipA.id,
      universityId: univA.id,
      universitySlug: univA.slug,
      email: studentUser.email,
      fullName: studentUser.fullName,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptA.id,
      roles: ["STUDENT"],
      permissions: ["event.read", "club.read"],
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    // Conversation and AgentRun for tool tracking
    testConversation = await administrativePrisma.conversation.create({
      data: {
        universityId: univA.id,
        activeMembershipId: organizerMembershipA.id,
        title: `P64 Tool Contract Verification ${suffix}`,
      },
    });
    cleanup.conversations.push(testConversation.id);

    testAgentRun = await administrativePrisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: testConversation.id,
        actorUserId: organizerUser.id,
        actorMembershipId: organizerMembershipA.id,
        agentType: "planner",
        modelName: "qwen3.5:4b",
        promptVersion: "ollama",
        status: "RUNNING",
      },
    });
    cleanup.runs.push(testAgentRun.id);

    // 6. Seed initial test events
    const baseNow = new Date(Date.now() + 86400000); // tomorrow
    const baseEnd = new Date(baseNow.getTime() + 8 * 3600000);

    draftEventA = await administrativePrisma.event.create({
      data: {
        universityId: univA.id,
        categoryId: categoryTechA.id,
        clubId: clubA.id,
        campusId: campusA.id,
        departmentId: deptA.id,
        title: `AI & Cloud Workshop ${suffix}`,
        slug: `ai-cloud-workshop-${suffix}`,
        status: EventStatus.DRAFT,
        visibility: EventVisibility.PUBLIC,
        eventType: EventType.IN_PERSON,
        startTime: baseNow,
        endTime: baseEnd,
        maxCapacity: 150,
      },
    });
    cleanup.events.push(draftEventA.id);

    approvedEventA = await administrativePrisma.event.create({
      data: {
        universityId: univA.id,
        categoryId: categoryTechA.id,
        clubId: clubA.id,
        campusId: campusA.id,
        departmentId: deptA.id,
        title: `Annual Tech Fest ${suffix}`,
        slug: `annual-tech-fest-${suffix}`,
        status: EventStatus.APPROVED,
        visibility: EventVisibility.PUBLIC,
        eventType: EventType.IN_PERSON,
        startTime: new Date(baseNow.getTime() + 2 * 86400000),
        endTime: new Date(baseNow.getTime() + 2 * 86400000 + 10 * 3600000),
        maxCapacity: 500,
      },
    });
    cleanup.events.push(approvedEventA.id);

    // Event in Univ B for isolation verification
    const eventB = await administrativePrisma.event.create({
      data: {
        universityId: univB.id,
        categoryId: categoryTechB.id,
        title: `Isolated Univ B Summit ${suffix}`,
        slug: `univ-b-summit-${suffix}`,
        status: EventStatus.PUBLISHED,
        visibility: EventVisibility.PUBLIC,
        eventType: EventType.IN_PERSON,
        startTime: baseNow,
        endTime: baseEnd,
      },
    });
    cleanup.events.push(eventB.id);

    registerModule03EventsTools();
  });

  afterAll(async () => {
    // Delete in reverse dependency order
    for (const confId of cleanup.confirmations) {
      await administrativePrisma.agentConfirmation.deleteMany({ where: { id: confId } });
    }
    for (const runId of cleanup.runs) {
      await administrativePrisma.toolExecution.deleteMany({ where: { agentRunId: runId } });
      await administrativePrisma.agentRun.deleteMany({ where: { id: runId } });
    }
    for (const convId of cleanup.conversations) {
      await administrativePrisma.conversation.deleteMany({ where: { id: convId } });
    }
    for (const evId of cleanup.events) {
      await administrativePrisma.entityStatusHistory.deleteMany({ where: { entityId: evId } });
      await administrativePrisma.eventDocument.deleteMany({ where: { eventId: evId } });
      await administrativePrisma.eventSession.deleteMany({ where: { eventId: evId } });
      await administrativePrisma.eventScheduleItem.deleteMany({ where: { eventId: evId } });
      await administrativePrisma.auditLog.deleteMany({ where: { entityId: evId } });
      await administrativePrisma.outboxEvent.deleteMany({ where: { aggregateId: evId } });
      await administrativePrisma.event.deleteMany({ where: { id: evId } });
    }
    for (const catId of cleanup.categories) {
      await administrativePrisma.eventCategory.deleteMany({ where: { id: catId } });
    }
    for (const clubId of cleanup.clubs) {
      await administrativePrisma.clubMembership.deleteMany({ where: { clubId } });
      await administrativePrisma.club.deleteMany({ where: { id: clubId } });
    }
    for (const sessId of cleanup.sessions) {
      await administrativePrisma.userSession.deleteMany({ where: { id: sessId } });
    }
    for (const memId of cleanup.memberships) {
      await administrativePrisma.membershipRole.deleteMany({ where: { universityMembershipId: memId } });
      await administrativePrisma.universityMembership.deleteMany({ where: { id: memId } });
    }
    for (const userId of cleanup.users) {
      await administrativePrisma.user.deleteMany({ where: { id: userId } });
    }
    for (const deptId of cleanup.departments) {
      await administrativePrisma.department.deleteMany({ where: { id: deptId } });
    }
    for (const campId of cleanup.campuses) {
      await administrativePrisma.campus.deleteMany({ where: { id: campId } });
    }
    for (const univId of cleanup.universities) {
      await administrativePrisma.university.deleteMany({ where: { id: univId } });
    }
    await administrativePrisma.$disconnect();
  });

  // =============================================================
  // 1. TOOL REGISTRY CANONICAL VERIFICATION
  // =============================================================

  it("registers all nine Module 03 canonical tools under specialist 'planner'", () => {
    const expectedTools = [
      { name: "search_events", riskTier: RiskTier.T0, permission: "event.read" },
      { name: "get_event", riskTier: RiskTier.T0, permission: "event.read" },
      { name: "create_event", riskTier: RiskTier.T1, permission: "event.create" },
      { name: "update_event", riskTier: RiskTier.T1, permission: "event.update" },
      { name: "add_schedule_item", riskTier: RiskTier.T1, permission: "event.update" },
      { name: "add_event_session", riskTier: RiskTier.T1, permission: "event.update" },
      { name: "attach_event_document", riskTier: RiskTier.T1, permission: "event.update" },
      { name: "publish_event", riskTier: RiskTier.T2, permission: "event.publish" },
      { name: "cancel_or_postpone_event", riskTier: RiskTier.T3, permission: "event.cancel" },
    ];

    for (const expected of expectedTools) {
      expect(toolRegistry.has(expected.name)).toBe(true);
      const def = toolRegistry.get(expected.name);
      expect(def).toBeDefined();
      expect(def!.specialist).toBe("planner");
      expect(def!.riskTier).toBe(expected.riskTier);
      expect(def!.permissionCode).toBe(expected.permission);
    }
  });

  // =============================================================
  // 2. TOOL CONTRACT: search_events (T0)
  // =============================================================

  it("search_events: filters events by query, category, and enforces tenant isolation", async () => {
    const result = (await toolRegistry.execute({
      name: "search_events",
      principal: organizerPrincipal,
      input: {
        query: "AI & Cloud",
      },
    })) as any;

    expect(result.status).toBe("SUCCESS");
    expect(result.data.items).toBeDefined();
    expect(result.data.items.length).toBeGreaterThanOrEqual(1);
    expect(result.data.items.some((e: any) => e.id === draftEventA.id)).toBe(true);

    // Tenant isolation: should not find Univ B event
    const isolationCheck = (await toolRegistry.execute({
      name: "search_events",
      principal: organizerPrincipal,
      input: {
        query: "Univ B Summit",
      },
    })) as any;

    expect(isolationCheck.status).toBe("SUCCESS");
    expect(isolationCheck.data.items.length).toBe(0);
  });

  it("search_events: resolves entity references for club and category", async () => {
    const result = (await toolRegistry.execute({
      name: "search_events",
      principal: organizerPrincipal,
      input: {
        club: { kind: "id", id: clubA.id },
        category: { kind: "code", code: categoryTechA.code },
      },
    })) as any;

    expect(result.status).toBe("SUCCESS");
    expect(result.data.items.length).toBeGreaterThanOrEqual(1);
  });

  // =============================================================
  // 3. TOOL CONTRACT: get_event (T0)
  // =============================================================

  it("get_event: looks up event by UUID, slug, and title", async () => {
    // 1. By UUID
    const byId = (await toolRegistry.execute({
      name: "get_event",
      principal: organizerPrincipal,
      input: { id: draftEventA.id },
    })) as any;
    expect(byId.status).toBe("SUCCESS");
    expect(byId.data.id).toBe(draftEventA.id);

    // 2. By slug
    const bySlug = (await toolRegistry.execute({
      name: "get_event",
      principal: organizerPrincipal,
      input: { slug: draftEventA.slug },
    })) as any;
    expect(bySlug.status).toBe("SUCCESS");
    expect(bySlug.data.title).toBe(draftEventA.title);

    // 3. By event reference
    const byRef = (await toolRegistry.execute({
      name: "get_event",
      principal: organizerPrincipal,
      input: { event: { kind: "slug", slug: draftEventA.slug } },
    })) as any;
    expect(byRef.status).toBe("SUCCESS");
    expect(byRef.data.id).toBe(draftEventA.id);
  });

  it("get_event: throws EventNotFoundError for non-existent event", async () => {
    await expect(
      toolRegistry.execute({
        name: "get_event",
        principal: organizerPrincipal,
        input: { slug: "completely-non-existent-event-slug" },
      }),
    ).rejects.toThrow();
  });

  // =============================================================
  // 4. TOOL CONTRACT: create_event (T1) -> DRAFT ONLY INVARIANT
  // =============================================================

  it("create_event: creates event draft with entity reference resolution and enforces DRAFT status", async () => {
    const start = new Date(Date.now() + 5 * 86400000);
    const end = new Date(start.getTime() + 6 * 3600000);

    const result = (await toolRegistry.execute({
      name: "create_event",
      principal: organizerPrincipal,
      input: {
        title: `Autonomous Agent Hackathon ${suffix}`,
        shortDescription: "A hands-on hackathon building multi-agent systems.",
        category: { kind: "code", code: categoryTechA.code },
        club: { kind: "id", id: clubA.id },
        eventType: EventType.IN_PERSON,
        visibility: EventVisibility.PUBLIC,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        maxCapacity: 200,
      },
    })) as any;

    expect(result.status).toBe("SUCCESS");
    const created = result.data;
    expect(created.id).toBeDefined();
    expect(created.title).toBe(`Autonomous Agent Hackathon ${suffix}`);
    // INVARIANT: All newly created events are in DRAFT status
    expect(created.status).toBe(EventStatus.DRAFT);
    expect(created.categoryId).toBe(categoryTechA.id);
    expect(created.clubId).toBe(clubA.id);
    cleanup.events.push(created.id);
  });

  it("create_event: rejects end time before start time", async () => {
    const start = new Date(Date.now() + 5 * 86400000);
    const end = new Date(start.getTime() - 3600000);

    await expect(
      toolRegistry.execute({
        name: "create_event",
        principal: organizerPrincipal,
        input: {
          title: `Invalid Date Event ${suffix}`,
          category: { kind: "code", code: categoryTechA.code },
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
      }),
    ).rejects.toThrow();
  });

  it("create_event: denies unauthorized student caller without event.create permission", async () => {
    const start = new Date(Date.now() + 5 * 86400000);
    const end = new Date(start.getTime() + 3600000);

    await expect(
      toolRegistry.execute({
        name: "create_event",
        principal: studentPrincipal,
        input: {
          title: `Student Unauthorized Event ${suffix}`,
          category: { kind: "code", code: categoryTechA.code },
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
      }),
    ).rejects.toThrow(PolicyDenialError);
  });

  // =============================================================
  // 5. TOOL CONTRACT: update_event (T1)
  // =============================================================

  it("update_event: updates draft event details and respects locked fields on approved events", async () => {
    // 1. Update draft event successfully
    const updateResult = (await toolRegistry.execute({
      name: "update_event",
      principal: organizerPrincipal,
      input: {
        id: draftEventA.id,
        shortDescription: "Updated short description for AI workshop.",
        maxCapacity: 180,
      },
    })) as any;

    expect(updateResult.status).toBe("SUCCESS");
    expect(updateResult.data.shortDescription).toBe("Updated short description for AI workshop.");
    expect(updateResult.data.maxCapacity).toBe(180);

    // 2. Attempt to modify locked capacity on an APPROVED event -> throws EventValidationError
    await expect(
      toolRegistry.execute({
        name: "update_event",
        principal: organizerPrincipal,
        input: {
          id: approvedEventA.id,
          maxCapacity: 999, // locked field on approved event
        },
      }),
    ).rejects.toThrow(/already been approved/);
  });

  // =============================================================
  // 6. TOOL CONTRACT: add_schedule_item (T1)
  // =============================================================

  it("add_schedule_item: adds agenda item within event dates and rejects items outside boundaries", async () => {
    const itemStart = new Date(draftEventA.startTime.getTime() + 3600000);
    const itemEnd = new Date(itemStart.getTime() + 2 * 3600000);

    const validResult = (await toolRegistry.execute({
      name: "add_schedule_item",
      principal: organizerPrincipal,
      input: {
        eventId: draftEventA.id,
        title: "Keynote: Architectural Foundations",
        description: "Opening keynote presentation.",
        startTime: itemStart.toISOString(),
        endTime: itemEnd.toISOString(),
        venueNotes: "Main Auditorium podium",
      },
    })) as any;

    expect(validResult.status).toBe("SUCCESS");
    expect(validResult.data.id).toBeDefined();
    expect(validResult.data.title).toBe("Keynote: Architectural Foundations");

    // Outside boundary: before event start
    const invalidStart = new Date(draftEventA.startTime.getTime() - 3600000);
    const invalidEnd = new Date(draftEventA.startTime.getTime() + 1800000);

    await expect(
      toolRegistry.execute({
        name: "add_schedule_item",
        principal: organizerPrincipal,
        input: {
          eventId: draftEventA.id,
          title: "Early Arrival (Invalid)",
          startTime: invalidStart.toISOString(),
          endTime: invalidEnd.toISOString(),
        },
      }),
    ).rejects.toThrow(/must fall within event dates/);
  });

  // =============================================================
  // 7. TOOL CONTRACT: add_event_session (T1)
  // =============================================================

  it("add_event_session: creates session with speakers and enforces capacity constraint", async () => {
    const sessionStart = new Date(draftEventA.startTime.getTime() + 2 * 3600000);
    const sessionEnd = new Date(sessionStart.getTime() + 2 * 3600000);

    const validResult = (await toolRegistry.execute({
      name: "add_event_session",
      principal: organizerPrincipal,
      input: {
        eventId: draftEventA.id,
        title: "Hands-on LLM Agent Lab",
        speakerDetails: [
          {
            name: "Dr. Evelyn Reed",
            title: "Principal Research Scientist",
            organization: "EventFlow AI Labs",
            topic: "Autonomous Tool Use",
          },
        ],
        startTime: sessionStart.toISOString(),
        endTime: sessionEnd.toISOString(),
        capacity: 50,
      },
    })) as any;

    expect(validResult.status).toBe("SUCCESS");
    expect(validResult.data.id).toBeDefined();
    expect(validResult.data.title).toBe("Hands-on LLM Agent Lab");

    // Capacity violation: session capacity (250) > event maxCapacity (180)
    await expect(
      toolRegistry.execute({
        name: "add_event_session",
        principal: organizerPrincipal,
        input: {
          eventId: draftEventA.id,
          title: "Over-capacity Session",
          startTime: sessionStart.toISOString(),
          endTime: sessionEnd.toISOString(),
          capacity: 500, // exceeds event maxCapacity
        },
      }),
    ).rejects.toThrow(/Session capacity.*cannot exceed parent event/);
  });

  // =============================================================
  // 8. TOOL CONTRACT: attach_event_document (T1)
  // =============================================================

  it("attach_event_document: attaches document with external URL", async () => {
    const docResult = (await toolRegistry.execute({
      name: "attach_event_document",
      principal: organizerPrincipal,
      input: {
        eventId: draftEventA.id,
        title: "Event Code of Conduct & Agenda",
        documentUrl: "https://example.com/docs/event-conduct.pdf",
        documentType: "GUIDELINES",
        isPublic: true,
      },
    })) as any;

    expect(docResult.status).toBe("SUCCESS");
    expect(docResult.data.id).toBeDefined();
    expect(docResult.data.title).toBe("Event Code of Conduct & Agenda");
    expect(docResult.data.documentUrl).toBe("https://example.com/docs/event-conduct.pdf");
  });

  // =============================================================
  // 9. TOOL CONTRACT: publish_event (T2 - Confirmation Gated)
  // =============================================================

  it("publish_event: preflight rejects DRAFT event with EventValidationError", async () => {
    // Attempting to publish draftEventA (status: DRAFT) must fail early in beforeConfirmation
    await expect(
      toolRegistry.execute({
        name: "publish_event",
        principal: organizerPrincipal,
        input: {
          eventId: draftEventA.id,
          publicationNotes: "Attempting to publish a draft directly",
        },
        conversationId: testConversation.id,
        agentRunId: testAgentRun.id,
      }),
    ).rejects.toThrow(/Only APPROVED events can be published/);
  });

  it("publish_event: generates T2 confirmation card for APPROVED event and executes upon confirmation", async () => {
    // 1. Initial attempt -> returns CONFIRMATION_REQUIRED
    const confirmRequired = (await toolRegistry.execute({
      name: "publish_event",
      principal: organizerPrincipal,
      input: {
        eventId: approvedEventA.id,
        publicationNotes: "Publishing Annual Tech Fest to all campuses.",
      },
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    expect(confirmRequired.status).toBe("CONFIRMATION_REQUIRED");
    expect(confirmRequired.riskTier).toBe(RiskTier.T2);
    expect(confirmRequired.confirmationId).toBeDefined();
    expect(confirmRequired.confirmationToken).toBeDefined();
    expect(confirmRequired.card).toBeDefined();
    expect(confirmRequired.card.title).toBe("Confirm Event Publication");
    cleanup.confirmations.push(confirmRequired.confirmationId);

    // 2. Human confirms the action via AgentConfirmationService
    await AgentConfirmationService.decideConfirmation({
      tokenOrId: confirmRequired.confirmationToken,
      decision: "CONFIRM",
      decidedByMembershipId: organizerMembershipA.id,
      universityId: univA.id,
    });

    // 3. Retry tool execution with confirmationToken -> transitions to PUBLISHED
    const publishExecuted = (await toolRegistry.execute({
      name: "publish_event",
      principal: organizerPrincipal,
      input: {
        eventId: approvedEventA.id,
        publicationNotes: "Publishing Annual Tech Fest to all campuses.",
      },
      confirmationToken: confirmRequired.confirmationToken,
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    expect(publishExecuted.status).toBe("SUCCESS");
    expect(publishExecuted.data.id).toBe(approvedEventA.id);
    expect(publishExecuted.data.status).toBe(EventStatus.PUBLISHED);
  });

  // =============================================================
  // 10. TOOL CONTRACT: cancel_or_postpone_event (T3 - Confirmation Gated)
  // =============================================================

  it("cancel_or_postpone_event: generates T3 confirmation card for cancellation and cancels event after approval", async () => {
    // 1. Initial attempt -> returns CONFIRMATION_REQUIRED
    const cancelPrompt = (await toolRegistry.execute({
      name: "cancel_or_postpone_event",
      principal: organizerPrincipal,
      input: {
        eventId: draftEventA.id,
        action: "CANCEL",
        reason: "Organizer scheduling conflict with international conference.",
      },
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    expect(cancelPrompt.status).toBe("CONFIRMATION_REQUIRED");
    expect(cancelPrompt.riskTier).toBe(RiskTier.T3);
    expect(cancelPrompt.confirmationId).toBeDefined();
    expect(cancelPrompt.card).toBeDefined();
    expect(cancelPrompt.card.title).toBe("Confirm Event Cancellation");
    cleanup.confirmations.push(cancelPrompt.confirmationId);

    // 2. Human confirms cancellation
    await AgentConfirmationService.decideConfirmation({
      tokenOrId: cancelPrompt.confirmationToken,
      decision: "CONFIRM",
      decidedByMembershipId: organizerMembershipA.id,
      universityId: univA.id,
    });

    // 3. Re-execute with confirmation token -> sets status to CANCELLED
    const cancelExecuted = (await toolRegistry.execute({
      name: "cancel_or_postpone_event",
      principal: organizerPrincipal,
      input: {
        eventId: draftEventA.id,
        action: "CANCEL",
        reason: "Organizer scheduling conflict with international conference.",
      },
      confirmationToken: cancelPrompt.confirmationToken,
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    expect(cancelExecuted.status).toBe("SUCCESS");
    expect(cancelExecuted.data.id).toBe(draftEventA.id);
    expect(cancelExecuted.data.status).toBe(EventStatus.CANCELLED);

    // 4. Preflight rejection on already cancelled event
    await expect(
      toolRegistry.execute({
        name: "cancel_or_postpone_event",
        principal: organizerPrincipal,
        input: {
          eventId: draftEventA.id,
          action: "CANCEL",
          reason: "Attempting to cancel an already cancelled event.",
        },
        conversationId: testConversation.id,
        agentRunId: testAgentRun.id,
      }),
    ).rejects.toThrow(/Cannot cancel event in terminal status/);
  });

  it("cancel_or_postpone_event: generates T3 confirmation for postponement, verifies zero mutation before approval, and updates dates upon approval", async () => {
    // 1. Create a dedicated event in APPROVED status
    const startTime = new Date(Date.now() + 86400000 * 20);
    const endTime = new Date(startTime.getTime() + 7200000);
    const eventToPostpone = await administrativePrisma.event.create({
      data: {
        universityId: univA.id,
        title: `Postpone Event Target ${suffix}`,
        slug: `postpone-target-${suffix}`,
        categoryId: categoryTechA.id,
        startTime,
        endTime,
        status: EventStatus.APPROVED,
      },
    });
    cleanup.events.push(eventToPostpone.id);

    const newStartTime = new Date(Date.now() + 86400000 * 25);
    const newEndTime = new Date(newStartTime.getTime() + 7200000);

    // 2. Request postponement -> T3 confirmation required
    const postponePrompt = (await toolRegistry.execute({
      name: "cancel_or_postpone_event",
      principal: organizerPrincipal,
      input: {
        eventId: eventToPostpone.id,
        action: "POSTPONE",
        reason: "Venue renovation delayed; moving back 5 days.",
        newStartTime: newStartTime.toISOString(),
        newEndTime: newEndTime.toISOString(),
      },
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    expect(postponePrompt.status).toBe("CONFIRMATION_REQUIRED");
    expect(postponePrompt.riskTier).toBe(RiskTier.T3);
    expect(postponePrompt.card.title).toBe("Confirm Event Postponement");
    cleanup.confirmations.push(postponePrompt.confirmationId);

    // 3. Verify zero mutation before approval: status is still APPROVED and start time unchanged
    const preCheck = await administrativePrisma.event.findUnique({ where: { id: eventToPostpone.id } });
    expect(preCheck?.status).toBe(EventStatus.APPROVED);
    expect(preCheck?.startTime.getTime()).toBe(startTime.getTime());

    // 4. Confirmation target immutability: CANCEL confirmation cannot authorize POSTPONE
    const fakeCancelToken = postponePrompt.confirmationToken;
    await expect(
      toolRegistry.execute({
        name: "cancel_or_postpone_event",
        principal: organizerPrincipal,
        input: {
          eventId: eventToPostpone.id,
          action: "CANCEL", // Different action!
          reason: "Venue renovation delayed; moving back 5 days.",
        },
        confirmationToken: fakeCancelToken,
        conversationId: testConversation.id,
        agentRunId: testAgentRun.id,
      }),
    ).rejects.toThrow();

    // 5. Human approves postponement
    await AgentConfirmationService.decideConfirmation({
      tokenOrId: postponePrompt.confirmationToken,
      decision: "CONFIRM",
      decidedByMembershipId: organizerMembershipA.id,
      universityId: univA.id,
    });

    // 6. Execute with valid token -> transitions to POSTPONED with updated dates
    const postponeExecuted = (await toolRegistry.execute({
      name: "cancel_or_postpone_event",
      principal: organizerPrincipal,
      input: {
        eventId: eventToPostpone.id,
        action: "POSTPONE",
        reason: "Venue renovation delayed; moving back 5 days.",
        newStartTime: newStartTime.toISOString(),
        newEndTime: newEndTime.toISOString(),
      },
      confirmationToken: postponePrompt.confirmationToken,
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    expect(postponeExecuted.status).toBe("SUCCESS");
    expect(postponeExecuted.data.id).toBe(eventToPostpone.id);
    expect(postponeExecuted.data.status).toBe(EventStatus.POSTPONED);
    expect(new Date(postponeExecuted.data.startTime).getTime()).toBe(newStartTime.getTime());
  });

  it("cancel_or_postpone_event: rejection prevents mutations and leaves event status unchanged", async () => {
    const startTime = new Date(Date.now() + 86400000 * 30);
    const endTime = new Date(startTime.getTime() + 3600000);
    const rejectTarget = await administrativePrisma.event.create({
      data: {
        universityId: univA.id,
        title: `Reject Cancel Target ${suffix}`,
        slug: `reject-cancel-target-${suffix}`,
        categoryId: categoryTechA.id,
        startTime,
        endTime,
        status: EventStatus.DRAFT,
      },
    });
    cleanup.events.push(rejectTarget.id);

    // 1. Request cancellation
    const cancelPrompt = (await toolRegistry.execute({
      name: "cancel_or_postpone_event",
      principal: organizerPrincipal,
      input: {
        eventId: rejectTarget.id,
        action: "CANCEL",
        reason: "Potential schedule clash.",
      },
      conversationId: testConversation.id,
      agentRunId: testAgentRun.id,
    })) as any;

    cleanup.confirmations.push(cancelPrompt.confirmationId);

    // 2. Human REJECTS cancellation
    await AgentConfirmationService.decideConfirmation({
      tokenOrId: cancelPrompt.confirmationToken,
      decision: "REJECT",
      decidedByMembershipId: organizerMembershipA.id,
      universityId: univA.id,
    });

    // 3. Execution with rejected token fails closed
    await expect(
      toolRegistry.execute({
        name: "cancel_or_postpone_event",
        principal: organizerPrincipal,
        input: {
          eventId: rejectTarget.id,
          action: "CANCEL",
          reason: "Potential schedule clash.",
        },
        confirmationToken: cancelPrompt.confirmationToken,
        conversationId: testConversation.id,
        agentRunId: testAgentRun.id,
      }),
    ).rejects.toThrow();

    // 4. Verify status is unchanged (remains DRAFT)
    const afterReject = await administrativePrisma.event.findUnique({ where: { id: rejectTarget.id } });
    expect(afterReject?.status).toBe(EventStatus.DRAFT);
  });
});
