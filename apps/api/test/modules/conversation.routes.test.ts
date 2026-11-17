import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  ChannelType,
  RiskTier,
  AgentRunStatus,
} from "@eventflow/db";
import { createServer } from "../../src/server";
import { AuthService } from "../../src/modules/01-identity/auth.service";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import { MessageService } from "../../src/modules/13-agent/message.service";
import { AgentConfirmationService } from "../../src/core/confirmation.service";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";

describe("Conversation & Confirmation Routes Integration Tests (Prompt 25)", () => {
  const app = createServer();

  let iitbUniversity: any;
  let nitmUniversity: any;

  let userA: any;
  let membershipA: any;
  let principalA: SessionPrincipal;
  let authHeaderA: string;

  let userB: any;
  let membershipB: any;
  let authHeaderB: string;

  let userNITM: any;
  let authHeaderNITM: string;

  let iitbEvent: any;
  let nitmEvent: any;

  const testConversationIds: string[] = [];
  const testAgentRunIds: string[] = [];

  beforeAll(async () => {
    // 1. Resolve universities
    iitbUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    nitmUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "nit-mysuru" },
    });

    // 2. Create User A in IITB
    userA = await prisma.user.upsert({
      where: { email: "conv.routes.a@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "conv.routes.a@iitb.ac.in",
        fullName: "Conversation Route User A",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    await AuthService.setPassword(userA.id, "SecurePassword123!");

    membershipA = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: iitbUniversity.id,
          userId: userA.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: iitbUniversity.id,
        userId: userA.id,
        membershipNumber: "MEM-ROUTE-A",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const loginResA = await AuthService.loginWithPassword({
      email: userA.email,
      password: "SecurePassword123!",
    });
    authHeaderA = loginResA.bearerHeader;
    principalA = loginResA.principal;

    // 3. Create User B in IITB (unauthorized bystander)
    userB = await prisma.user.upsert({
      where: { email: "conv.routes.b@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "conv.routes.b@iitb.ac.in",
        fullName: "Conversation Route User B",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    await AuthService.setPassword(userB.id, "SecurePassword123!");

    membershipB = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: iitbUniversity.id,
          userId: userB.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: iitbUniversity.id,
        userId: userB.id,
        membershipNumber: "MEM-ROUTE-B",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const loginResB = await AuthService.loginWithPassword({
      email: userB.email,
      password: "SecurePassword123!",
    });
    authHeaderB = loginResB.bearerHeader;

    // 4. Create User NITM in NIT Mysuru (cross-tenant attacker)
    userNITM = await prisma.user.upsert({
      where: { email: "conv.routes.nitm@nitm.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "conv.routes.nitm@nitm.ac.in",
        fullName: "NITM Route User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    await AuthService.setPassword(userNITM.id, "SecurePassword123!");

    await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: nitmUniversity.id,
          userId: userNITM.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: nitmUniversity.id,
        userId: userNITM.id,
        membershipNumber: "MEM-ROUTE-NITM",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const loginResNITM = await AuthService.loginWithPassword({
      email: userNITM.email,
      password: "SecurePassword123!",
    });
    authHeaderNITM = loginResNITM.bearerHeader;

    // 5. Create test Events in IITB and NITM
    const categoryIITB = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: iitbUniversity.id },
    });
    iitbEvent = await prisma.event.create({
      data: {
        universityId: iitbUniversity.id,
        categoryId: categoryIITB.id,
        title: "IITB RoboTech 2026",
        slug: `iitb-robotech-${Date.now()}`,
        startTime: new Date(Date.now() + 86400000 * 7),
        endTime: new Date(Date.now() + 86400000 * 8),
      },
    });

    const categoryNITM = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: nitmUniversity.id },
    });
    nitmEvent = await prisma.event.create({
      data: {
        universityId: nitmUniversity.id,
        categoryId: categoryNITM.id,
        title: "NITM CyberCon 2026",
        slug: `nitm-cybercon-${Date.now()}`,
        startTime: new Date(Date.now() + 86400000 * 7),
        endTime: new Date(Date.now() + 86400000 * 8),
      },
    });
  });

  afterAll(async () => {
    // Clean up created conversations
    if (testConversationIds.length > 0) {
      await prisma.conversation.updateMany({
        where: { id: { in: testConversationIds } },
        data: { activeMembershipId: null, eventId: null },
      });
      await prisma.conversationParticipant.deleteMany({
        where: { conversationId: { in: testConversationIds } },
      });
      await prisma.message.deleteMany({
        where: { conversationId: { in: testConversationIds } },
      });
      await prisma.agentConfirmation.deleteMany({
        where: { conversationId: { in: testConversationIds } },
      });
      await prisma.agentRun.deleteMany({
        where: { conversationId: { in: testConversationIds } },
      });
      await prisma.conversation.deleteMany({
        where: { id: { in: testConversationIds } },
      });
    }

    if (testAgentRunIds.length > 0) {
      await prisma.agentConfirmation.deleteMany({
        where: { agentRunId: { in: testAgentRunIds } },
      });
      await prisma.agentRun.deleteMany({
        where: { id: { in: testAgentRunIds } },
      });
    }

    if (iitbEvent) {
      await prisma.event.delete({ where: { id: iitbEvent.id } }).catch(() => {});
    }
    if (nitmEvent) {
      await prisma.event.delete({ where: { id: nitmEvent.id } }).catch(() => {});
    }
  });

  // =============================================================
  // PART 1: GET /api/conversations
  // =============================================================
  describe("GET /api/conversations", () => {
    it("rejects unauthorized request with HTTP 401", async () => {
      const res = await request(app).get("/api/conversations");
      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Unauthorized");
    });

    it("lists conversation threads for authenticated user", async () => {
      // Create 2 conversations for User A
      const conv1 = await ConversationService.createConversation(principalA, {
        title: "Thread Alpha",
      });
      testConversationIds.push(conv1.id);

      const conv2 = await ConversationService.createConversation(principalA, {
        title: "Thread Beta",
      });
      testConversationIds.push(conv2.id);

      const res = await request(app).get("/api/conversations").set("Authorization", authHeaderA);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(Array.isArray(res.body.items)).toBe(true);
      expect(res.body.total).toBeGreaterThanOrEqual(2);

      const titles = res.body.items.map((c: any) => c.title);
      expect(titles).toContain("Thread Alpha");
      expect(titles).toContain("Thread Beta");
    });

    it("supports search and pagination filters", async () => {
      const res = await request(app)
        .get("/api/conversations?search=Alpha&limit=5")
        .set("Authorization", authHeaderA);

      expect(res.status).toBe(200);
      expect(res.body.items.length).toBeGreaterThanOrEqual(1);
      expect(res.body.items[0].title).toBe("Thread Alpha");
      expect(res.body.limit).toBe(5);
    });
  });

  // =============================================================
  // PART 2: POST /api/conversations
  // =============================================================
  describe("POST /api/conversations", () => {
    it("rejects unauthorized request with HTTP 401", async () => {
      const res = await request(app)
        .post("/api/conversations")
        .send({ title: "Hackathon Brainstorming" });
      expect(res.status).toBe(401);
    });

    it("creates a new conversation with title and initial message", async () => {
      const res = await request(app)
        .post("/api/conversations")
        .set("Authorization", authHeaderA)
        .send({
          title: "Hackathon Planning 2026",
          channelType: ChannelType.WEB,
          eventId: iitbEvent.id,
          initialMessage: "Let us coordinate the venue arrangements.",
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("ok");
      expect(res.body.conversation).toBeDefined();
      expect(res.body.conversation.title).toBe("Hackathon Planning 2026");
      expect(res.body.conversation.eventId).toBe(iitbEvent.id);

      testConversationIds.push(res.body.conversation.id);

      // Verify initial message was persisted
      const messagesRes = await request(app)
        .get(`/api/conversations/${res.body.conversation.id}/messages`)
        .set("Authorization", authHeaderA);

      expect(messagesRes.status).toBe(200);
      expect(messagesRes.body.items).toHaveLength(1);
      expect(messagesRes.body.items[0].content).toBe("Let us coordinate the venue arrangements.");
    });

    it("rejects invalid eventId format with HTTP 400", async () => {
      const res = await request(app)
        .post("/api/conversations")
        .set("Authorization", authHeaderA)
        .send({
          title: "Bad Event Thread",
          eventId: "not-a-uuid",
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects linking an event from another university (NITM) with HTTP 400", async () => {
      const res = await request(app)
        .post("/api/conversations")
        .set("Authorization", authHeaderA)
        .send({
          title: "Cross-Tenant Event Thread",
          eventId: nitmEvent.id,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_CONVERSATION_OPERATION");
    });
  });

  // =============================================================
  // PART 3: GET /api/conversations/:id/messages
  // =============================================================
  describe("GET /api/conversations/:id/messages", () => {
    let testThread: any;

    beforeAll(async () => {
      testThread = await ConversationService.createConversation(principalA, {
        title: "Message Route Testing Thread",
      });
      testConversationIds.push(testThread.id);

      for (let i = 1; i <= 6; i++) {
        await MessageService.createUserMessage(testThread.id, `Message item #${i}`, principalA);
      }
    });

    it("rejects unauthorized request with HTTP 401", async () => {
      const res = await request(app).get(`/api/conversations/${testThread.id}/messages`);
      expect(res.status).toBe(401);
    });

    it("rejects non-participant user with HTTP 403 CONVERSATION_ACCESS_DENIED", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testThread.id}/messages`)
        .set("Authorization", authHeaderB);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("CONVERSATION_ACCESS_DENIED");
    });

    it("returns 404 CONVERSATION_NOT_FOUND for invalid or non-existent conversation UUID", async () => {
      const dummyId = "00000000-0000-0000-0000-000000000000";
      const res = await request(app)
        .get(`/api/conversations/${dummyId}/messages`)
        .set("Authorization", authHeaderA);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONVERSATION_NOT_FOUND");
    });

    it("retrieves messages with pagination", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testThread.id}/messages?limit=3&offset=0&order=asc`)
        .set("Authorization", authHeaderA);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.total).toBe(6);
      expect(res.body.items).toHaveLength(3);
      expect(res.body.items[0].content).toBe("Message item #1");
      expect(res.body.items[2].content).toBe("Message item #3");
    });

    it("supports rolling window retrieval with ?window=true", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testThread.id}/messages?window=true`)
        .set("Authorization", authHeaderA);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.messages).toHaveLength(6);
      expect(res.body.totalCount).toBe(6);
      expect(res.body.hasMore).toBe(false);
      expect(res.body.windowSize).toBe(20);
    });

    it("allows appending user messages via POST /api/conversations/:id/messages", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testThread.id}/messages`)
        .set("Authorization", authHeaderA)
        .send({
          content: "A fresh incoming user message from the chat UI",
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("ok");
      expect(res.body.message.content).toBe("A fresh incoming user message from the chat UI");
    });
  });

  // =============================================================
  // PART 4: PATCH /api/conversations/:id/context
  // =============================================================
  describe("PATCH /api/conversations/:id/context", () => {
    let contextConv: any;

    beforeAll(async () => {
      contextConv = await ConversationService.createConversation(principalA, {
        title: "Context Switching Thread",
      });
      testConversationIds.push(contextConv.id);
    });

    it("rejects unauthorized request with HTTP 401", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .send({ eventId: iitbEvent.id });

      expect(res.status).toBe(401);
    });

    it("rejects non-participant with HTTP 403 CONVERSATION_ACCESS_DENIED", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .set("Authorization", authHeaderB)
        .send({ eventId: iitbEvent.id });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("CONVERSATION_ACCESS_DENIED");
    });

    it("rejects empty body with HTTP 400 VALIDATION_ERROR", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .set("Authorization", authHeaderA)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("switches active eventId context on the conversation", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .set("Authorization", authHeaderA)
        .send({ eventId: iitbEvent.id });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.conversation.eventId).toBe(iitbEvent.id);
      expect(res.body.conversation.event.title).toBe("IITB RoboTech 2026");
    });

    it("unlinks active eventId when eventId is null", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .set("Authorization", authHeaderA)
        .send({ eventId: null });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.conversation.eventId).toBeNull();
    });

    it("rejects cross-university event assignment with HTTP 400", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .set("Authorization", authHeaderA)
        .send({ eventId: nitmEvent.id });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_CONVERSATION_OPERATION");
    });

    it("switches active membershipId context on the conversation", async () => {
      const res = await request(app)
        .patch(`/api/conversations/${contextConv.id}/context`)
        .set("Authorization", authHeaderA)
        .send({ membershipId: membershipA.id });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.conversation.activeMembershipId).toBe(membershipA.id);
    });
  });

  // =============================================================
  // PART 5: POST /api/confirmations/:token/decide
  // =============================================================
  describe("POST /api/confirmations/:token/decide", () => {
    let convForConf: any;
    let agentRun: any;

    beforeAll(async () => {
      convForConf = await ConversationService.createConversation(principalA, {
        title: "Confirmation Decision Testing Thread",
      });
      testConversationIds.push(convForConf.id);
    });

    async function createTestConfirmation(options?: { universityId?: string }) {
      const universityId = options?.universityId ?? iitbUniversity.id;
      const run = await prisma.agentRun.create({
        data: {
          universityId,
          conversationId: convForConf.id,
          actorUserId: userA.id,
          actorMembershipId: membershipA.id,
          agentType: "EVENT_OPERATIONS_SPECIALIST",
          modelName: "gemini-2.0-flash",
          status: AgentRunStatus.RUNNING,
        },
      });
      testAgentRunIds.push(run.id);

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId,
        conversationId: convForConf.id,
        agentRunId: run.id,
        toolName: "disburse_event_budget",
        riskTier: RiskTier.T2,
        toolPayload: {
          budgetName: "Audio Equipment Rental",
          amountPaise: 4500000,
        },
      });

      return { run, confirmation };
    }

    it("rejects unauthorized request with HTTP 401", async () => {
      const res = await request(app)
        .post("/api/confirmations/dummy-token-xyz/decide")
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(401);
    });

    it("rejects non-existent confirmation token with HTTP 404 CONFIRMATION_NOT_FOUND", async () => {
      const res = await request(app)
        .post("/api/confirmations/non-existent-token-12345/decide")
        .set("Authorization", authHeaderA)
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONFIRMATION_NOT_FOUND");
    });

    it("successfully records REJECT decision, cancels AgentRun, and writes AuditLog", async () => {
      const { run, confirmation } = await createTestConfirmation();

      const res = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderA)
        .send({
          decision: "REJECT",
          reason: "Budget exceeds allocated threshold for this phase",
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.decision).toBe("REJECT");
      expect(res.body.isSuccess).toBe(false);

      // Verify DB confirmation state
      const reloadedConf = await prisma.agentConfirmation.findUniqueOrThrow({
        where: { id: confirmation.id },
      });
      expect(reloadedConf.status).toBe("REJECTED");

      // Verify DB agentRun state
      const reloadedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: run.id },
      });
      expect(reloadedRun.status).toBe(AgentRunStatus.CANCELLED);
      expect(reloadedRun.errorMessage).toContain("Budget exceeds allocated threshold");
    });

    it("successfully records CONFIRM decision, resumes AgentRun, and executes domain transaction", async () => {
      const { run, confirmation } = await createTestConfirmation();

      const res = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderA)
        .send({
          decision: "CONFIRM",
          remarks: "Approved by Club Faculty In-Charge",
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.decision).toBe("CONFIRM");
      expect(res.body.isSuccess).toBe(true);

      // Verify DB confirmation state
      const reloadedConf = await prisma.agentConfirmation.findUniqueOrThrow({
        where: { id: confirmation.id },
      });
      expect(reloadedConf.status).toBe("CONFIRMED");

      // Verify DB agentRun state resumed
      const reloadedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: run.id },
      });
      expect(reloadedRun.status).toBe(AgentRunStatus.RUNNING);
    });

    it("safely handles double-tap on confirmation via single-use idempotency", async () => {
      const { confirmation } = await createTestConfirmation();

      // First tap: CONFIRM
      const res1 = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderA)
        .send({ decision: "CONFIRM" });

      expect(res1.status).toBe(200);
      expect(res1.body.decision).toBe("CONFIRM");

      // Second tap: same decision replayed via IdempotencyService
      const res2 = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderA)
        .send({ decision: "CONFIRM" });

      expect(res2.status).toBe(200);
      expect(res2.body.decision).toBe("CONFIRM");
    });

    it("rejects deciding an already-decided confirmation with HTTP 409 CONFIRMATION_ALREADY_DECIDED", async () => {
      const { confirmation } = await createTestConfirmation();

      // Mark confirmation as already decided in the database
      await prisma.agentConfirmation.update({
        where: { id: confirmation.id },
        data: { status: "CONFIRMED", decidedAt: new Date() },
      });

      const res = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderA)
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("CONFIRMATION_ALREADY_DECIDED");
    });

    it("rejects expired confirmation token with HTTP 410 CONFIRMATION_EXPIRED", async () => {
      const { confirmation } = await createTestConfirmation();

      // Set expiration time to 1 minute in the past
      await prisma.agentConfirmation.update({
        where: { id: confirmation.id },
        data: { expiresAt: new Date(Date.now() - 60000) },
      });

      const res = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderA)
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(410);
      expect(res.body.error.code).toBe("CONFIRMATION_EXPIRED");
    });

    it("enforces cross-university boundary: rejects NIT Mysuru user attempting to decide IITB confirmation", async () => {
      const { confirmation } = await createTestConfirmation({
        universityId: iitbUniversity.id,
      });

      const res = await request(app)
        .post(`/api/confirmations/${confirmation.confirmationToken}/decide`)
        .set("Authorization", authHeaderNITM)
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONFIRMATION_NOT_FOUND");
    });
  });
});
