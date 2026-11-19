import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  AgentRunStatus,
  MessageSenderType,
} from "@eventflow/db";
import { createServer } from "../../src/server";
import { AuthService } from "../../src/modules/01-identity/auth.service";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import {
  defaultAgentStreamRunner,
  setAgentStreamRunner,
  resetAgentStreamRunner,
  type SseThoughtPayload,
  type SsePlanUpdatePayload,
  type SseToolCallPayload,
  type SseUiCardPayload,
  type SseTextDeltaPayload,
  type SseDonePayload,
} from "../../src/modules/13-agent/stream.routes";
import { type SessionPrincipal } from "../../src/core/identity.resolver";

/**
 * Helper to parse raw SSE text stream into structured event objects.
 */
function parseSseEvents(raw: string): Array<{ event: string; data: any }> {
  const blocks = raw.split("\n\n").filter((b) => b.trim().length > 0);
  const events: Array<{ event: string; data: any }> = [];

  for (const block of blocks) {
    const lines = block.split("\n");
    let eventName = "message";
    let dataStr = "";

    for (const line of lines) {
      if (line.startsWith("event: ")) {
        eventName = line.slice(7).trim();
      } else if (line.startsWith("data: ")) {
        dataStr = line.slice(6).trim();
      }
    }

    if (dataStr) {
      try {
        events.push({ event: eventName, data: JSON.parse(dataStr) });
      } catch {
        events.push({ event: eventName, data: dataStr });
      }
    }
  }

  return events;
}

describe("SSE Streaming Endpoint Integration Tests (Prompt 26)", () => {
  const app = createServer();

  let iitbUniversity: any;
  let nitmUniversity: any;

  let userA: any;
  let membershipA: any;
  let principalA: SessionPrincipal;
  let authHeaderA: string;

  let userB: any;
  let authHeaderB: string;

  let userNITM: any;
  let authHeaderNITM: string;

  let testConversation: any;
  const createdConversationIds: string[] = [];

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    setAgentStreamRunner(defaultAgentStreamRunner);
    // 1. Resolve universities
    iitbUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    nitmUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "nit-mysuru" },
    });

    // 2. Create User A in IIT Bengaluru
    userA = await prisma.user.upsert({
      where: { email: "stream.user.a@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "stream.user.a@iitb.ac.in",
        fullName: "Stream User A",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    await AuthService.setPassword(userA.id, "StreamPassword123!");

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
        membershipNumber: "MEM-STREAM-A",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const loginResA = await AuthService.loginWithPassword({
      email: userA.email,
      password: "StreamPassword123!",
    });
    authHeaderA = loginResA.bearerHeader;
    principalA = loginResA.principal;

    // 3. Create User B in IIT Bengaluru (non-participant bystander)
    userB = await prisma.user.upsert({
      where: { email: "stream.user.b@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "stream.user.b@iitb.ac.in",
        fullName: "Stream User B",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    await AuthService.setPassword(userB.id, "StreamPassword123!");

    await prisma.universityMembership.upsert({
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
        membershipNumber: "MEM-STREAM-B",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const loginResB = await AuthService.loginWithPassword({
      email: userB.email,
      password: "StreamPassword123!",
    });
    authHeaderB = loginResB.bearerHeader;

    // 4. Create User NITM in NIT Mysuru (cross-tenant)
    userNITM = await prisma.user.upsert({
      where: { email: "stream.user.nitm@nitm.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "stream.user.nitm@nitm.ac.in",
        fullName: "Stream User NITM",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    await AuthService.setPassword(userNITM.id, "StreamPassword123!");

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
        membershipNumber: "MEM-STREAM-NITM",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const loginResNITM = await AuthService.loginWithPassword({
      email: userNITM.email,
      password: "StreamPassword123!",
    });
    authHeaderNITM = loginResNITM.bearerHeader;

    // 5. Create active conversation for User A
    testConversation = await ConversationService.createConversation(principalA, {
      title: "Active SSE Streaming Thread",
    });
    createdConversationIds.push(testConversation.id);
  });

  afterAll(async () => {
    resetAgentStreamRunner();

    if (createdConversationIds.length > 0) {
      await prisma.conversation.updateMany({
        where: { id: { in: createdConversationIds } },
        data: { activeMembershipId: null, eventId: null },
      });
      await prisma.conversationParticipant.deleteMany({
        where: { conversationId: { in: createdConversationIds } },
      });
      await prisma.message.deleteMany({
        where: { conversationId: { in: createdConversationIds } },
      });
      await prisma.agentRun.deleteMany({
        where: { conversationId: { in: createdConversationIds } },
      });
      await prisma.conversation.deleteMany({
        where: { id: { in: createdConversationIds } },
      });
    }
  });

  // =============================================================
  // PART 1: Access Control & Input Validation
  // =============================================================
  describe("Part 1: Access Control & Input Validation", () => {
    it("rejects unauthenticated request with HTTP 401", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .send({ content: "Hello agent" });

      expect(res.status).toBe(401);
    });

    it("rejects non-existent conversation with HTTP 404 CONVERSATION_NOT_FOUND", async () => {
      const dummyId = "00000000-0000-0000-0000-000000000000";
      const res = await request(app)
        .post(`/api/conversations/${dummyId}/stream`)
        .set("Authorization", authHeaderA)
        .send({ content: "Hello agent" });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONVERSATION_NOT_FOUND");
    });

    it("rejects non-participant user with HTTP 403 CONVERSATION_ACCESS_DENIED", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderB)
        .send({ content: "Unauthorized eavesdropping attempt" });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("CONVERSATION_ACCESS_DENIED");
    });

    it("rejects cross-university user with HTTP 404 CONVERSATION_NOT_FOUND (Multi-Tenant)", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderNITM)
        .send({ content: "Cross-tenant intrusion attempt" });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONVERSATION_NOT_FOUND");
    });

    it("rejects empty or missing message content with HTTP 400 VALIDATION_ERROR", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderA)
        .send({ content: "   " });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  // =============================================================
  // PART 2: Immediate Message Persistence & SSE Headers
  // =============================================================
  describe("Part 2: Immediate Message Persistence & SSE Headers", () => {
    it("immediately saves the user Message before streaming and sets SSE headers", async () => {
      const userPrompt = `Persist immediately test: timestamp ${Date.now()}`;

      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderA)
        .send({ content: userPrompt });

      // Verify HTTP status & SSE headers
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toContain("text/event-stream");
      expect(res.headers["cache-control"]).toContain("no-cache");
      expect(res.headers["connection"]).toBe("keep-alive");

      // Verify user message was persisted in PostgreSQL
      const persistedUserMsg = await prisma.message.findFirst({
        where: {
          conversationId: testConversation.id,
          content: userPrompt,
          senderType: MessageSenderType.USER,
        },
      });

      expect(persistedUserMsg).toBeDefined();
      expect(persistedUserMsg?.senderUserId).toBe(userA.id);
      expect(persistedUserMsg?.senderMembershipId).toBe(membershipA.id);

      // Verify conversation lastMessageAt was touched
      const reloadedConv = await prisma.conversation.findUniqueOrThrow({
        where: { id: testConversation.id },
      });
      expect(reloadedConv.lastMessageAt).toBeDefined();
    });
  });

  // =============================================================
  // PART 3: Streams All 6 Typed Events: thought, plan_update, tool_call, ui_card, text_delta, done
  // =============================================================
  describe("Part 3: Streaming of All 6 Typed Events", () => {
    it("streams thought, plan_update, tool_call, ui_card, text_delta, and done for budget request", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderA)
        .send({
          content: "Please provide a budget allocation breakdown for our upcoming symposium.",
        });

      expect(res.status).toBe(200);

      const events = parseSseEvents(res.text);
      expect(events.length).toBeGreaterThanOrEqual(6);

      const eventNames = events.map((e) => e.event);

      // 1. Verify 'thought' event
      expect(eventNames).toContain("thought");
      const thoughtEvent = events.find((e) => e.event === "thought");
      expect(thoughtEvent).toBeDefined();
      const thoughtData = thoughtEvent?.data as SseThoughtPayload;
      expect(typeof thoughtData.thought).toBe("string");
      expect(thoughtData.thought.length).toBeGreaterThan(0);

      // 2. Verify 'plan_update' event
      expect(eventNames).toContain("plan_update");
      const planEvent = events.find((e) => e.event === "plan_update");
      expect(planEvent).toBeDefined();
      const planData = planEvent?.data as SsePlanUpdatePayload;
      expect(planData.steps).toBeInstanceOf(Array);
      expect(planData.steps.length).toBeGreaterThanOrEqual(2);
      expect(planData.steps[0]?.status).toBe("COMPLETED");

      // 3. Verify 'tool_call' event
      expect(eventNames).toContain("tool_call");
      const toolEvent = events.find((e) => e.event === "tool_call");
      expect(toolEvent).toBeDefined();
      const toolData = toolEvent?.data as SseToolCallPayload;
      expect(toolData.toolName).toBe("budget_calculate_allocation");
      expect(toolData.status).toBe("EXECUTED");

      // 4. Verify 'ui_card' event
      expect(eventNames).toContain("ui_card");
      const cardEvent = events.find((e) => e.event === "ui_card");
      expect(cardEvent).toBeDefined();
      const cardData = cardEvent?.data as SseUiCardPayload;
      expect(cardData.cardType).toBe("BUDGET_CARD");
      expect(cardData.cardData).toBeDefined();

      // 5. Verify 'text_delta' events
      expect(eventNames).toContain("text_delta");
      const textDeltas = events.filter((e) => e.event === "text_delta");
      expect(textDeltas.length).toBeGreaterThanOrEqual(2);
      const firstDelta = textDeltas[0]?.data as SseTextDeltaPayload;
      expect(firstDelta.delta.length).toBeGreaterThan(0);

      // 6. Verify 'done' event
      expect(eventNames).toContain("done");
      const doneEvent = events.find((e) => e.event === "done");
      expect(doneEvent).toBeDefined();
      const doneData = doneEvent?.data as SseDonePayload;
      expect(doneData.status).toBe("COMPLETED");
      expect(doneData.agentRunId).toBeDefined();
      expect(doneData.messageId).toBeDefined();
      expect(doneData.totalTokens).toBeGreaterThan(0);

      // Verify persisted AGENT message in database
      const agentMsg = await prisma.message.findUniqueOrThrow({
        where: { id: doneData.messageId },
      });
      expect(agentMsg.senderType).toBe(MessageSenderType.AGENT);
      expect(agentMsg.uiPayload).toBeDefined();
    });

    it("streams confirmation tool_call and CONFIRMATION_CARD ui_card for resource-committing action", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderA)
        .send({ content: "I want to reserve the main campus auditorium for the hackathon." });

      expect(res.status).toBe(200);

      const events = parseSseEvents(res.text);

      // Check tool_call indicates confirmation is required
      const toolCall = events.find((e) => e.event === "tool_call");
      expect(toolCall).toBeDefined();
      expect(toolCall?.data.status).toBe("REQUIRES_CONFIRMATION");
      expect(toolCall?.data.riskTier).toBe("T2");
      expect(toolCall?.data.confirmationToken).toBeDefined();

      // Check ui_card delivers CONFIRMATION_CARD
      const uiCard = events.find((e) => e.event === "ui_card");
      expect(uiCard).toBeDefined();
      expect(uiCard?.data.cardType).toBe("CONFIRMATION_CARD");
      expect(uiCard?.data.riskTier).toBe("T2");

      // Check done event signals WAITING_CONFIRMATION
      const doneEvent = events.find((e) => e.event === "done");
      expect(doneEvent?.data.status).toBe("WAITING_CONFIRMATION");

      // Verify AgentRun record in database is in WAITING_FOR_CONFIRMATION status
      const agentRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: doneEvent?.data.agentRunId },
      });
      expect(agentRun.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);
    });

    it("streams TICKET_QR_CARD ui_card for attendee ticket issuance", async () => {
      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderA)
        .send({ content: "Generate my attendee registration pass and ticket QR code." });

      expect(res.status).toBe(200);

      const events = parseSseEvents(res.text);

      const uiCard = events.find((e) => e.event === "ui_card");
      expect(uiCard).toBeDefined();
      expect(uiCard?.data.cardType).toBe("TICKET_QR_CARD");
      expect(uiCard?.data.cardData.ticketCode).toBe("EF-PASS-8891");
    });
  });

  // =============================================================
  // PART 4: Pluggable Runner & Mid-Stream Error Handling
  // =============================================================
  describe("Part 4: Pluggable Runner & Mid-Stream Error Handling", () => {
    it("handles mid-stream runner failure by emitting error and done with status FAILED", async () => {
      // Inject failing runner
      setAgentStreamRunner(async ({ emitter, userMessage }) => {
        emitter.sendThought("Beginning execution before fatal domain failure...");
        emitter.sendError(
          "INSUFFICIENT_FUNDS",
          "University club budget account has insufficient funds.",
        );
        emitter.sendDone({ status: "FAILED" });
      });

      const res = await request(app)
        .post(`/api/conversations/${testConversation.id}/stream`)
        .set("Authorization", authHeaderA)
        .send({ content: "Trigger mid-stream error scenario" });

      expect(res.status).toBe(200);

      const events = parseSseEvents(res.text);
      expect(events.map((e) => e.event)).toContain("error");
      expect(events.map((e) => e.event)).toContain("done");

      const errorEvent = events.find((e) => e.event === "error");
      expect(errorEvent?.data.code).toBe("INSUFFICIENT_FUNDS");

      const doneEvent = events.find((e) => e.event === "done");
      expect(doneEvent?.data.status).toBe("FAILED");
    });
  });
});
