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
  ClubRole,
} from "@eventflow/db";
import { SessionPrincipalImpl, type SessionPrincipal } from "../src/core/identity.resolver";
import { toolRegistry } from "../src/core/tool-registry";
import { AgentRuntime } from "../src/core/agent-runtime";
import { MockLlmGateway } from "../src/core/mock-llm-gateway";
import "../src/specialists/tools/mod03-events.tools";

describe("Prompt 64 Deterministic AgentRuntime Integration: Module 03 Event Tools", () => {
  const administrativePrisma = new PrismaClient({
    datasources: { db: { url: process.env.MIGRATION_DATABASE_URL ?? process.env.DATABASE_URL } },
  });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  let univA: { id: string; slug: string };
  let campusA: { id: string };
  let deptCSE: { id: string };
  let catTech: { id: string; name: string; code: string };
  let clubRobotics: { id: string };
  let organizerPrincipal: SessionPrincipal;
  let conversationId: string;

  const ids = {
    users: [] as string[],
    memberships: [] as string[],
    sessions: [] as string[],
    conversations: [] as string[],
    clubs: [] as string[],
    categories: [] as string[],
    events: [] as string[],
  };

  beforeAll(async () => {
    univA = await administrativePrisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
      select: { id: true, slug: true },
    });

    await administrativePrisma.tenantAiQuota.upsert({
      where: { universityId: univA.id },
      create: {
        universityId: univA.id,
        tokensUsedToday: 0,
        spendTodayPaise: 0n,
        hardStopEnabled: false,
        quotaResetAt: new Date(Date.now() + 86400000),
      },
      update: {
        tokensUsedToday: 0,
        spendTodayPaise: 0n,
        hardStopEnabled: false,
      },
    });

    campusA = await administrativePrisma.campus.findFirstOrThrow({
      where: { universityId: univA.id, code: "IITB-MAIN" },
      select: { id: true },
    });

    deptCSE = await administrativePrisma.department.findFirstOrThrow({
      where: { universityId: univA.id, code: "CSE" },
      select: { id: true },
    });

    const cat = await administrativePrisma.eventCategory.create({
      data: {
        universityId: univA.id,
        name: `Robotics & AI ${suffix}`,
        code: `ROBO-${suffix}`,
      },
    });
    catTech = cat;
    ids.categories.push(cat.id);

    const club = await administrativePrisma.club.create({
      data: {
        universityId: univA.id,
        campusId: campusA.id,
        departmentId: deptCSE.id,
        name: `Robotics Society ${suffix}`,
        slug: `robo-society-${suffix}`,
        status: CommonStatus.ACTIVE,
      },
    });
    clubRobotics = { id: club.id };
    ids.clubs.push(club.id);

    // User & Membership
    const user = await administrativePrisma.user.create({
      data: {
        email: `planner.agent.${suffix}@iitb.ac.in`,
        passwordHash: "$2b$10$abcdefg1234567890",
        fullName: `Planner Agent Organizer ${suffix}`,
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    ids.users.push(user.id);

    const membership = await administrativePrisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: user.id,
        membershipNumber: `ORG-AG-${suffix}`,
        membershipStatus: MembershipStatus.ACTIVE,
        campusId: campusA.id,
        departmentId: deptCSE.id,
        joinedAt: new Date(),
      },
    });
    ids.memberships.push(membership.id);

    const roleOrg = await administrativePrisma.role.findFirstOrThrow({
      where: { universityId: univA.id, code: "ORGANIZER" },
    });
    await administrativePrisma.membershipRole.create({
      data: {
        universityMembershipId: membership.id,
        roleId: roleOrg.id,
      },
    });

    await administrativePrisma.clubMembership.create({
      data: {
        clubId: clubRobotics.id,
        universityMembershipId: membership.id,
        role: ClubRole.PRESIDENT,
        status: CommonStatus.ACTIVE,
      },
    });

    const session = await administrativePrisma.userSession.create({
      data: {
        userId: user.id,
        activeMembershipId: membership.id,
        sessionTokenHash: crypto.createHash("sha256").update(`tok-ag-${suffix}`).digest("hex"),
        expiresAt: new Date(Date.now() + 86400000),
      },
    });
    ids.sessions.push(session.id);

    organizerPrincipal = new SessionPrincipalImpl({
      userId: user.id,
      sessionId: session.id,
      membershipId: membership.id,
      universityId: univA.id,
      universitySlug: univA.slug,
      email: user.email,
      fullName: user.fullName,
      membershipStatus: MembershipStatus.ACTIVE,
      isSuperAdmin: false,
      campusId: campusA.id,
      departmentId: deptCSE.id,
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
          clubId: clubRobotics.id,
          role: ClubRole.PRESIDENT,
          status: CommonStatus.ACTIVE,
        },
      ],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
    });

    // Seed existing event for search
    const existingEv = await administrativePrisma.event.create({
      data: {
        universityId: univA.id,
        campusId: campusA.id,
        departmentId: deptCSE.id,
        categoryId: catTech.id,
        clubId: clubRobotics.id,
        title: `Existing National Robotics Challenge ${suffix}`,
        slug: `existing-robo-challenge-${suffix}`,
        eventType: EventType.IN_PERSON,
        visibility: EventVisibility.PUBLIC,
        status: EventStatus.PUBLISHED,
        startTime: new Date("2026-12-01T09:00:00Z"),
        endTime: new Date("2026-12-02T18:00:00Z"),
        maxCapacity: 200,
      },
    });
    ids.events.push(existingEv.id);

    // Create Conversation
    const conv = await administrativePrisma.conversation.create({
      data: {
        universityId: univA.id,
        activeMembershipId: membership.id,
        title: "Event Management Multi-Turn Conversation",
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
    if (ids.conversations.length > 0) {
      await administrativePrisma.agentConfirmation.deleteMany({
        where: { conversationId: { in: ids.conversations } },
      });
      await administrativePrisma.toolExecution.deleteMany({
        where: { agentRun: { conversationId: { in: ids.conversations } } },
      });
      await administrativePrisma.agentPlanStep.deleteMany({
        where: { plan: { agentRun: { conversationId: { in: ids.conversations } } } },
      });
      await administrativePrisma.agentPlan.deleteMany({
        where: { agentRun: { conversationId: { in: ids.conversations } } },
      });
      await administrativePrisma.agentRun.deleteMany({ where: { conversationId: { in: ids.conversations } } });
      await administrativePrisma.conversationParticipant.deleteMany({
        where: { conversationId: { in: ids.conversations } },
      });
      await administrativePrisma.message.deleteMany({ where: { conversationId: { in: ids.conversations } } });
      await administrativePrisma.conversation.deleteMany({ where: { id: { in: ids.conversations } } });
    }
    if (ids.events.length > 0) {
      await administrativePrisma.entityStatusHistory.deleteMany({ where: { entityId: { in: ids.events } } });
      await administrativePrisma.eventDocument.deleteMany({ where: { eventId: { in: ids.events } } });
      await administrativePrisma.eventSession.deleteMany({ where: { eventId: { in: ids.events } } });
      await administrativePrisma.eventScheduleItem.deleteMany({ where: { eventId: { in: ids.events } } });
      await administrativePrisma.auditLog.deleteMany({ where: { entityId: { in: ids.events } } });
      await administrativePrisma.outboxEvent.deleteMany({ where: { aggregateId: { in: ids.events } } });
      await administrativePrisma.event.deleteMany({ where: { id: { in: ids.events } } });
    }
    if (ids.clubs.length > 0) {
      await administrativePrisma.clubMembership.deleteMany({ where: { clubId: { in: ids.clubs } } });
      await administrativePrisma.club.deleteMany({ where: { id: { in: ids.clubs } } });
    }
    if (ids.categories.length > 0) {
      await administrativePrisma.eventCategory.deleteMany({ where: { id: { in: ids.categories } } });
    }
    if (ids.sessions.length > 0) {
      await administrativePrisma.userSession.deleteMany({ where: { id: { in: ids.sessions } } });
    }
    if (ids.memberships.length > 0) {
      await administrativePrisma.membershipRole.deleteMany({ where: { universityMembershipId: { in: ids.memberships } } });
      await administrativePrisma.universityMembership.deleteMany({ where: { id: { in: ids.memberships } } });
    }
    if (ids.users.length > 0) {
      await administrativePrisma.user.deleteMany({ where: { id: { in: ids.users } } });
    }
    await administrativePrisma.$disconnect();
  });

  it("orchestrates Turn 1: conversational event search via planner specialist and search_events tool", async () => {
    const mockLlm = new MockLlmGateway({ toolRegistry });

    mockLlm.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Search existing robotics events",
            needsClarification: false,
            suggestedTools: ["search_events"],
          }),
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_search_1",
              name: "search_events",
              arguments: {
                query: "Robotics Challenge",
              },
            },
          ],
          finishReason: "TOOL_CALL",
          usage: { promptTokens: 350, completionTokens: 30, totalTokens: 380 },
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "I found 1 existing event: Existing National Robotics Challenge scheduled for Dec 01, 2026.",
          toolCalls: [],
          finishReason: "STOP",
          usage: { promptTokens: 450, completionTokens: 40, totalTokens: 490 },
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
    });

    const result = await runtime.executeTurn({
      principal: organizerPrincipal,
      conversationId,
      userMessage: "Search for our existing robotics events",
    });

    expect(result.status).toBe("COMPLETED");
    expect(result.finalMessageId).toBeDefined();

    const finalMsg = await administrativePrisma.message.findUniqueOrThrow({
      where: { id: result.finalMessageId! },
    });
    expect(finalMsg.content).toContain("Existing National Robotics Challenge");
  });

  it("orchestrates Turn 2: conversational event creation via create_event tool strictly in DRAFT status", async () => {
    const mockLlm = new MockLlmGateway({ toolRegistry });
    const eventStartTime = "2026-12-15T09:00:00.000Z";
    const eventEndTime = "2026-12-15T18:00:00.000Z";

    mockLlm.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Create a new event draft for Autonomous Drone Workshop",
            needsClarification: false,
            suggestedTools: ["create_event"],
          }),
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_create_1",
              name: "create_event",
              arguments: {
                title: `Autonomous Drone Workshop ${suffix}`,
                shortDescription: "A full-day workshop on autonomous UAV quadcopter navigation.",
                category: { kind: "code", code: catTech.code },
                club: { kind: "id", id: clubRobotics.id },
                startTime: eventStartTime,
                endTime: eventEndTime,
                maxCapacity: 80,
              },
            },
          ],
          finishReason: "TOOL_CALL",
          usage: { promptTokens: 420, completionTokens: 60, totalTokens: 480 },
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: `I have created the event draft 'Autonomous Drone Workshop ${suffix}' in DRAFT status for Dec 15, 2026.`,
          toolCalls: [],
          finishReason: "STOP",
          usage: { promptTokens: 520, completionTokens: 45, totalTokens: 565 },
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
    });

    const result = await runtime.executeTurn({
      principal: organizerPrincipal,
      conversationId,
      userMessage: `Create a draft event for Autonomous Drone Workshop ${suffix} on Dec 15, 2026 from 9am to 6pm in our Robotics category.`,
    });

    expect(result.status).toBe("COMPLETED");

    // Verify DB creation in DRAFT status
    const createdEvent = await administrativePrisma.event.findFirstOrThrow({
      where: {
        universityId: univA.id,
        title: `Autonomous Drone Workshop ${suffix}`,
      },
    });

    expect(createdEvent.status).toBe(EventStatus.DRAFT);
    expect(createdEvent.maxCapacity).toBe(80);
    ids.events.push(createdEvent.id);
  });

  it("orchestrates Turn 3: adding schedule item via add_schedule_item tool", async () => {
    const createdEvent = await administrativePrisma.event.findFirstOrThrow({
      where: {
        universityId: univA.id,
        title: `Autonomous Drone Workshop ${suffix}`,
      },
    });

    const mockLlm = new MockLlmGateway({ toolRegistry });

    mockLlm.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Add keynote schedule item to Autonomous Drone Workshop",
            needsClarification: false,
            suggestedTools: ["add_schedule_item"],
          }),
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_schedule_1",
              name: "add_schedule_item",
              arguments: {
                eventId: createdEvent.id,
                title: "Opening Keynote: Autonomous Flight Principles",
                description: "Foundational talk on optical flow and sensor fusion.",
                startTime: "2026-12-15T09:30:00.000Z",
                endTime: "2026-12-15T11:00:00.000Z",
              },
            },
          ],
          finishReason: "TOOL_CALL",
          usage: { promptTokens: 400, completionTokens: 55, totalTokens: 455 },
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "The opening keynote schedule item has been added from 9:30 AM to 11:00 AM.",
          toolCalls: [],
          finishReason: "STOP",
          usage: { promptTokens: 500, completionTokens: 35, totalTokens: 535 },
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
    });

    const result = await runtime.executeTurn({
      principal: organizerPrincipal,
      conversationId,
      userMessage: "Add an opening keynote to the agenda from 9:30am to 11am.",
    });

    expect(result.status).toBe("COMPLETED");

    const scheduleItem = await administrativePrisma.eventScheduleItem.findFirstOrThrow({
      where: {
        eventId: createdEvent.id,
        title: "Opening Keynote: Autonomous Flight Principles",
      },
    });

    expect(scheduleItem).toBeDefined();
    expect(scheduleItem.sequenceOrder).toBeGreaterThanOrEqual(1);
  });
});
