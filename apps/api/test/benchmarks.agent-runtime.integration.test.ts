import "dotenv/config";
import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });
import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AccountStatus,
  CommonStatus,
  EventStatus,
  EventType,
  EventVisibility,
  MembershipStatus,
  PrismaClient,
  ReportStatus,
} from "@eventflow/db";
import { SessionPrincipalImpl, type SessionPrincipal } from "../src/core/identity.resolver";
import { toolRegistry } from "../src/core/tool-registry";
import { AgentRuntime } from "../src/core/agent-runtime";
import { MockLlmGateway } from "../src/core/mock-llm-gateway";

describe("Prompt 63 Deterministic AgentRuntime Integration: Historical Event Benchmarks", () => {
  const administrativePrisma = new PrismaClient({
    datasources: { db: { url: process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL } },
  });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  let univA: { id: string };
  let campusA: { id: string };
  let deptCSE: { id: string };
  let catHackathon: { id: string; name: string };
  let organizerPrincipal: SessionPrincipal;
  let conversationId: string;

  const ids = {
    users: [] as string[],
    memberships: [] as string[],
    sessions: [] as string[],
    conversations: [] as string[],
    events: [] as string[],
    budgets: [] as string[],
    metrics: [] as string[],
    reports: [] as string[],
  };

  beforeAll(async () => {
    univA = await administrativePrisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
      select: { id: true },
    });

    campusA = await administrativePrisma.campus.findFirstOrThrow({
      where: { universityId: univA.id, code: "IITB-MAIN" },
      select: { id: true },
    });

    deptCSE = await administrativePrisma.department.findFirstOrThrow({
      where: { universityId: univA.id, code: "CSE" },
      select: { id: true },
    });

    const catH = await administrativePrisma.eventCategory.findFirst({
      where: { universityId: univA.id, code: "HACKATHON" },
      select: { id: true, name: true },
    });
    if (catH) {
      catHackathon = catH;
    } else {
      const createdCat = await administrativePrisma.eventCategory.create({
        data: {
          universityId: univA.id,
          name: `Hackathons ${suffix}`,
          code: `HACK-${suffix}`,
        },
      });
      catHackathon = { id: createdCat.id, name: createdCat.name };
    }

    // User & Membership
    const user = await administrativePrisma.user.create({
      data: {
        email: `planner.bench.${suffix}@iitb.ac.in`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Planner Bench Organizer ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    ids.users.push(user.id);

    const membership = await administrativePrisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: user.id,
        membershipNumber: `ORG-RT-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        joinedAt: new Date(),
      },
    });
    ids.memberships.push(membership.id);

    // Assign ORGANIZER role in DB so EntityResolver recognizes authorization
    const roleOrg = await administrativePrisma.role.findFirstOrThrow({
      where: { universityId: univA.id, code: "ORGANIZER" },
    });
    await administrativePrisma.membershipRole.create({
      data: {
        universityMembershipId: membership.id,
        roleId: roleOrg.id,
      },
    });

    const session = await administrativePrisma.userSession.create({
      data: {
        userId: user.id,
        activeMembershipId: membership.id,
        sessionTokenHash: crypto.createHash("sha256").update(`tok-rt-${suffix}`).digest("hex"),
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    ids.sessions.push(session.id);

    organizerPrincipal = new SessionPrincipalImpl({
      userId: user.id,
      sessionId: session.id,
      membershipId: membership.id,
      universityId: univA.id,
      universitySlug: "iit-bengaluru",
      email: user.email,
      fullName: user.fullName,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptCSE.id,
      roles: ["ORGANIZER"],
      permissions: ["event.read", "budget.read", "report.generate", "venue.read", "directory.read"],
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    // Seed a completed historical event with budget, metrics and challenge report
    const ev = await administrativePrisma.event.create({
      data: {
        universityId: univA.id,
        campusId: campusA.id,
        departmentId: deptCSE.id,
        categoryId: catHackathon.id,
        title: `CSE Annual Hackathon 2024 ${suffix}`,
        slug: `cse-annual-hack-2024-${suffix}`,
        eventType: EventType.IN_PERSON,
        visibility: EventVisibility.PUBLIC,
        status: EventStatus.COMPLETED,
        startTime: new Date("2025-03-10T09:00:00Z"),
        endTime: new Date("2025-03-11T18:00:00Z"),
        timezone: "Asia/Kolkata",
        maxCapacity: 250,
      },
    });
    ids.events.push(ev.id);

    const b = await administrativePrisma.budget.create({
      data: {
        universityId: univA.id,
        eventId: ev.id,
        totalAllocatedPaise: 10_000_000n, // ₹100,000
        totalSpentPaise: 8_500_000n, // ₹85,000
        currency: "INR",
        status: CommonStatus.ACTIVE,
      },
    });
    ids.budgets.push(b.id);

    const mReg = await administrativePrisma.eventMetric.create({
      data: {
        universityId: univA.id,
        eventId: ev.id,
        metricKey: "registrations_count",
        metricValue: 200,
        calculatedAt: new Date(),
      },
    });
    ids.metrics.push(mReg.id);

    const mAtt = await administrativePrisma.eventMetric.create({
      data: {
        universityId: univA.id,
        eventId: ev.id,
        metricKey: "actual_attendees",
        metricValue: 170,
        calculatedAt: new Date(),
      },
    });
    ids.metrics.push(mAtt.id);

    const rep = await administrativePrisma.eventReport.create({
      data: {
        universityId: univA.id,
        eventId: ev.id,
        summary: "Previous CSE Hackathon Report",
        participantCount: 170,
        challenges: "Wi-Fi bandwidth congestion and registration desk queues caused opening delays.",
        status: ReportStatus.PUBLISHED,
      },
    });
    ids.reports.push(rep.id);

    // Create Conversation record
    const conv = await administrativePrisma.conversation.create({
      data: {
        universityId: univA.id,
        activeMembershipId: membership.id,
        title: "Benchmark Planning Conversation",
      },
    });
    conversationId = conv.id;
    ids.conversations.push(conv.id);

    await administrativePrisma.conversationParticipant.create({
      data: {
        conversationId: conv.id,
        userId: user.id,
      },
    });
  });

  afterAll(async () => {
    if (ids.reports.length > 0) {
      await administrativePrisma.eventReport.deleteMany({ where: { id: { in: ids.reports } } });
    }
    if (ids.metrics.length > 0) {
      await administrativePrisma.eventMetric.deleteMany({ where: { id: { in: ids.metrics } } });
    }
    if (ids.budgets.length > 0) {
      await administrativePrisma.budget.deleteMany({ where: { id: { in: ids.budgets } } });
    }
    if (ids.events.length > 0) {
      await administrativePrisma.event.deleteMany({ where: { id: { in: ids.events } } });
    }
    if (ids.conversations.length > 0) {
      await administrativePrisma.toolExecution.deleteMany({
        where: { agentRun: { conversationId: { in: ids.conversations } } },
      });
      await administrativePrisma.agentRun.deleteMany({ where: { conversationId: { in: ids.conversations } } });
      await administrativePrisma.message.deleteMany({ where: { conversationId: { in: ids.conversations } } });
      await administrativePrisma.conversation.deleteMany({ where: { id: { in: ids.conversations } } });
    }
    if (ids.sessions.length > 0) {
      await administrativePrisma.userSession.deleteMany({ where: { id: { in: ids.sessions } } });
    }
    if (ids.memberships.length > 0) {
      await administrativePrisma.universityMembership.deleteMany({ where: { id: { in: ids.memberships } } });
    }
    if (ids.users.length > 0) {
      await administrativePrisma.user.deleteMany({ where: { id: { in: ids.users } } });
    }
    await administrativePrisma.$disconnect();
  });

  it("orchestrates user historical benchmark query through planner specialist and get_historical_event_benchmarks tool", async () => {
    const mockLlm = new MockLlmGateway({ toolRegistry });

    // Scripted turns:
    // Turn 1: FAST slot router classifies intent -> planner specialist
    // Turn 2: REASONING slot invokes get_historical_event_benchmarks tool
    // Turn 3: REASONING slot produces grounded response using calculated benchmarks
    mockLlm.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Query historical event benchmarks for CSE hackathons",
            needsClarification: false,
            suggestedTools: ["get_historical_event_benchmarks"],
          }),
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_benchmarks_1",
              name: "get_historical_event_benchmarks",
              arguments: {
                category: { kind: "name", name: catHackathon.name },
                department: { kind: "code", code: "CSE" },
                lookbackMonths: 36,
              },
            },
          ],
          finishReason: "TOOL_CALL",
          usage: { promptTokens: 400, completionTokens: 45, totalTokens: 445 },
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "Based on previous CSE hackathons, the average attendance rate is 85% with an average spent budget of ₹85,000 out of ₹100,000 allocated. Key challenges reported were Wi-Fi bandwidth congestion and registration desk queues.",
          toolCalls: [],
          finishReason: "STOP",
          usage: { promptTokens: 650, completionTokens: 75, totalTokens: 725 },
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
    });

    const userMessage = "What can we learn from previous CSE hackathons before organizing a new one?";

    const result = await runtime.executeTurn({
      principal: organizerPrincipal,
      conversationId,
      userMessage,
    });

    // 1. Verify response and routing
    expect(result.status).toBe("COMPLETED");
    expect(result.finalMessageId).toBeDefined();

    const finalMsg = await administrativePrisma.message.findUniqueOrThrow({
      where: { id: result.finalMessageId! },
    });
    expect(finalMsg.content).toContain("85%");
    expect(finalMsg.content).toContain("Wi-Fi");

    // 2. Verify database persistence
    const agentRun = await administrativePrisma.agentRun.findFirst({
      where: { id: result.agentRunId },
      include: { toolExecutions: true },
    });

    expect(agentRun).toBeDefined();
    expect(agentRun?.status).toBe("COMPLETED");
    expect(agentRun?.agentType).toBeDefined();
    expect(agentRun?.toolExecutions.length).toBe(1);
    expect(agentRun?.toolExecutions[0]!.toolName).toBe("get_historical_event_benchmarks");
    expect(agentRun?.toolExecutions[0]!.riskTier).toBe("T0");
    expect(agentRun?.toolExecutions[0]!.isSuccess).toBe(true);
  });
});
