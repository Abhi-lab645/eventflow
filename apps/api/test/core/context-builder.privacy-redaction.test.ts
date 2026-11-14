import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  contextBuilder,
  sanitizeModelHistoryContent,
} from "../../src/core/context-builder";
import type { SessionPrincipal } from "../../src/core/identity.resolver";
import {
  AccountStatus,
  CommonStatus,
  MembershipStatus,
  MessageSenderType,
  PrismaClient,
  withTenantContext,
} from "@eventflow/db";

describe("Prompt 54.1 Historical Privacy & Token Redaction Suite", () => {
  const adminDb = new PrismaClient({
    datasources: { db: { url: process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL } },
  });

  let testUniv: any;
  let testUser: any;
  let testMembership: any;
  let principal: SessionPrincipal;
  let testConv: any;
  let testMsgUser: any;
  let testMsgAgentLeak: any;

  beforeAll(async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    testUniv = await adminDb.university.create({
      data: {
        name: `Privacy Test Univ ${suffix}`,
        slug: `privacy-univ-${suffix}`,
        code: `PRV-${suffix.toUpperCase()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    testUser = await adminDb.user.create({
      data: {
        email: `privacy.tester.${suffix}@eventflow.test`,
        fullName: "Privacy Tester",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    testMembership = await adminDb.universityMembership.create({
      data: {
        universityId: testUniv.id,
        userId: testUser.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    principal = {
      userId: testUser.id,
      membershipId: testMembership.id,
      universityId: testUniv.id,
      universitySlug: testUniv.slug,
      email: testUser.email,
      fullName: testUser.fullName,
      isSuperAdmin: false,
      campusId: null,
      departmentId: null,
      membershipStatus: "ACTIVE",
      roles: ["ORGANIZER"],
      permissions: ["directory.read", "club.read"],
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
      hasPermission: () => true,
      hasAnyPermission: () => true,
      hasRole: () => true,
    } as unknown as SessionPrincipal;

    testConv = await adminDb.conversation.create({
      data: {
        universityId: testUniv.id,
        activeMembershipId: testMembership.id,
        title: "Synthetic Pre-Fix Thread",
        rollingSummary:
          "Previous summary: Aarav (organizer.aarav@iitb.ac.in) confirmed token 7d3d9c442eb8c9ae6df9afedc5ffcc73c532457cdd9e176d9768c0030bbcdb80.",
        participants: {
          create: {
            userId: testUser.id,
            universityMembershipId: testMembership.id,
          },
        },
      },
    });

    testMsgUser = await adminDb.message.create({
      data: {
        conversationId: testConv.id,
        senderType: MessageSenderType.USER,
        content: "Who am I in this university?",
      },
    });

    testMsgAgentLeak = await adminDb.message.create({
      data: {
        conversationId: testConv.id,
        senderType: MessageSenderType.AGENT,
        content:
          "You are Aarav Mehta (organizer.aarav@iitb.ac.in), phone: +919876543210, Membership ID: c53f96f3-9e8c-4417-a74a-7ef917d3a8a1. Action Token: ac7253dff014219cdc676fef1565054f8f5bad4cb79d7a93a5eaeaff397fadd0.",
      },
    });
  });

  afterAll(async () => {
    if (testConv?.id) {
      await adminDb.message.deleteMany({ where: { conversationId: testConv.id } }).catch(() => {});
      await adminDb.conversationParticipant.deleteMany({ where: { conversationId: testConv.id } }).catch(() => {});
      await adminDb.conversation.delete({ where: { id: testConv.id } }).catch(() => {});
    }
    if (testMembership?.id) {
      await adminDb.universityMembership.delete({ where: { id: testMembership.id } }).catch(() => {});
    }
    if (testUser?.id) {
      await adminDb.user.delete({ where: { id: testUser.id } }).catch(() => {});
    }
    if (testUniv?.id) {
      await adminDb.university.delete({ where: { id: testUniv.id } }).catch(() => {});
    }
    await adminDb.$disconnect();
  });

  describe("sanitizeModelHistoryContent unit tests", () => {
    it("redacts raw confirmation tokens and API keys across all message types", () => {
      const rawToken64 = "7d3d9c442eb8c9ae6df9afedc5ffcc73c532457cdd9e176d9768c0030bbcdb80";
      const rawSecTok = "sec-tok-21c0445a-1794734891678";
      const bearer = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.xyz";
      const apiKey = "AIzaSyD-1234567890abcdefghijklmnopqrstuv";

      const text = `Action paused. Token: ${rawToken64} or ${rawSecTok}. Use ${bearer} and ${apiKey}.`;

      const sanitizedAgent = sanitizeModelHistoryContent(text, "AGENT");
      expect(sanitizedAgent).not.toContain(rawToken64);
      expect(sanitizedAgent).not.toContain(rawSecTok);
      expect(sanitizedAgent).not.toContain(bearer);
      expect(sanitizedAgent).not.toContain(apiKey);
      expect(sanitizedAgent).toContain("[CONFIRMATION_TOKEN_REDACTED]");
      expect(sanitizedAgent).toContain("Bearer [REDACTED]");
      expect(sanitizedAgent).toContain("[REDACTED_API_KEY]");

      const sanitizedUser = sanitizeModelHistoryContent(text, "USER");
      expect(sanitizedUser).not.toContain(rawToken64);
      expect(sanitizedUser).not.toContain(rawSecTok);
      expect(sanitizedUser).toContain("[CONFIRMATION_TOKEN_REDACTED]");
    });

    it("masks emails, phone numbers, and internal UUIDs in agent, tool, and summary text", () => {
      const agentLeak =
        "I found record for Aarav Mehta (organizer.aarav@iitb.ac.in), phone: +919876543210, Membership ID: c53f96f3-9e8c-4417-a74a-7ef917d3a8a1.";

      const sanitizedAgent = sanitizeModelHistoryContent(agentLeak, "AGENT");
      expect(sanitizedAgent).not.toContain("organizer.aarav@iitb.ac.in");
      expect(sanitizedAgent).not.toContain("+919876543210");
      expect(sanitizedAgent).not.toContain("c53f96f3-9e8c-4417-a74a-7ef917d3a8a1");
      expect(sanitizedAgent).toContain("[EMAIL_MASKED]");
      expect(sanitizedAgent).toContain("[PHONE_MASKED]");
      expect(sanitizedAgent).toContain("[ID_REDACTED]");

      const sanitizedTool = sanitizeModelHistoryContent(agentLeak, "TOOL");
      expect(sanitizedTool).toContain("[EMAIL_MASKED]");
      expect(sanitizedTool).toContain("[ID_REDACTED]");

      const sanitizedSummary = sanitizeModelHistoryContent(agentLeak, "SUMMARY");
      expect(sanitizedSummary).toContain("[EMAIL_MASKED]");
      expect(sanitizedSummary).toContain("[ID_REDACTED]");
    });

    it("preserves legitimate user-authored text and query parameters", () => {
      const userPrompt = "Invite synthetic colleague new.member@eventflow.test as a student";
      const sanitized = sanitizeModelHistoryContent(userPrompt, "USER");
      expect(sanitized).toBe(userPrompt);
      expect(sanitized).toContain("new.member@eventflow.test");
    });
  });

  describe("ContextBuilder integration with pre-fix conversation history", () => {
    it("ensures historical messages in context are sanitized before reaching model while preserving DB immutability", async () => {
      const result = await contextBuilder.buildContext({
        principal,
        conversationId: testConv.id,
        currentUserMessage: "List my clubs.",
        specialistIds: ["admin"],
      });

      // 1. Verify history messages sent to model are sanitized
      const agentHistoryMsg = result.messages.find((m) => m.role === "assistant");
      expect(agentHistoryMsg).toBeDefined();
      expect(agentHistoryMsg!.content).not.toContain("organizer.aarav@iitb.ac.in");
      expect(agentHistoryMsg!.content).not.toContain("c53f96f3-9e8c-4417-a74a-7ef917d3a8a1");
      expect(agentHistoryMsg!.content).not.toContain("+919876543210");
      expect(agentHistoryMsg!.content).not.toContain(
        "ac7253dff014219cdc676fef1565054f8f5bad4cb79d7a93a5eaeaff397fadd0",
      );
      expect(agentHistoryMsg!.content).toContain("[EMAIL_MASKED]");
      expect(agentHistoryMsg!.content).toContain("[PHONE_MASKED]");
      expect(agentHistoryMsg!.content).toContain("[ID_REDACTED]");
      expect(agentHistoryMsg!.content).toContain("[CONFIRMATION_TOKEN_REDACTED]");

      // 2. Verify rolling summary in system instruction is sanitized
      expect(result.systemInstruction).not.toContain("organizer.aarav@iitb.ac.in");
      expect(result.systemInstruction).not.toContain(
        "7d3d9c442eb8c9ae6df9afedc5ffcc73c532457cdd9e176d9768c0030bbcdb80",
      );
      expect(result.systemInstruction).toContain("[EMAIL_MASKED]");
      expect(result.systemInstruction).toContain("[CONFIRMATION_TOKEN_REDACTED]");

      // 3. Verify database records remain authentic and unmodified (immutability requirement)
      const dbAgentMsg = await adminDb.message.findUniqueOrThrow({
        where: { id: testMsgAgentLeak.id },
      });
      expect(dbAgentMsg.content).toContain("organizer.aarav@iitb.ac.in");
      expect(dbAgentMsg.content).toContain("c53f96f3-9e8c-4417-a74a-7ef917d3a8a1");
      expect(dbAgentMsg.content).toContain(
        "ac7253dff014219cdc676fef1565054f8f5bad4cb79d7a93a5eaeaff397fadd0",
      );
    });
  });
});
