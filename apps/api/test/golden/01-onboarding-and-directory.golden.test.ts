import "dotenv/config";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  ConfirmationStatus,
  AgentRunStatus,
  MemoryScope,
  RiskTier,
  PlanStatus,
  MessageSenderType,
  withTenantContext,
} from "@eventflow/db";
import {
  createGoldenHarness,
  type GoldenHarness,
} from "./golden-test-harness";
import {
  AgentConfirmationService,
  ConfirmationExpiredError,
  ConfirmationAlreadyDecidedError,
} from "../../src/core/confirmation.service";
import {
  RunInspectorService,
  RunInspectorNotFoundError,
  RunInspectorForbiddenError,
} from "../../src/modules/13-agent/run-inspector.service";
import { PolicyDenialError } from "../../src/core/policy-engine";
import { ContextBuilder } from "../../src/core/context-builder";

function parseSseEvents(raw: string): Array<{ event: string; data: Record<string, any> }> {
  return raw.split("\n\n").flatMap((block) => {
    const event = block.match(/^event: (.+)$/m)?.[1];
    const data = block.match(/^data: (.+)$/m)?.[1];
    return event && data ? [{ event, data: JSON.parse(data) }] : [];
  });
}

describe("Prompt 57: Golden Conversation — Onboarding, Directory & Confirmation", () => {
  let harness: GoldenHarness;
  let conversationId: string;
  let invitationConfirmationToken: string;
  let inviteeEmail: string;

  beforeAll(async () => {
    harness = await createGoldenHarness();
    inviteeEmail = `sarah.connor.${harness.env.suffix}@univ-a.ac.in`;
    const conv = await harness.createConversation(
      harness.env.personas.admin.principal,
      "Golden Onboarding & Directory Thread",
    );
    conversationId = conv.id;
  });

  afterAll(async () => {
    await harness.cleanup();
  });

  // =============================================================
  // SECTION 1: PRIMARY 9-TURN DETERMINISTIC GOLDEN CONVERSATION
  // =============================================================

  describe("Section 1: Primary Golden Conversation (Turns 1–9)", () => {
    // -----------------------------------------------------------
    // Turn 1: Identity & Roles (whoami)
    // -----------------------------------------------------------
    it("Turn 1: verifies caller identity, university membership, and roles via whoami", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Check caller identity and permissions",
              needsClarification: false,
              suggestedTools: ["whoami"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_whoami_1",
                name: "whoami",
                arguments: {},
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: `You are Priya Admin, an active administrator at ${harness.env.univA.name}. You hold the ADMINISTRATOR role with full governance capabilities.`,
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 180, completionTokens: 45, totalTokens: 225 },
          },
        },
      ]);

      const { result, finalText, events } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Who am I and what can I do here?",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(result.stepsExecuted).toBe(1);
      expect(finalText).toContain("Priya Admin");
      expect(finalText).toContain(harness.env.univA.name);
      expect(events.doneEvent?.status).toBe("COMPLETED");

      // Verify tool execution record
      const toolExec = await harness.adminPrisma.toolExecution.findFirst({
        where: { agentRunId: result.agentRunId, toolName: "whoami" },
      });
      expect(toolExec).not.toBeNull();
      expect(toolExec?.isSuccess).toBe(true);
      expect(toolExec?.riskTier).toBe(RiskTier.T0);
      expect((toolExec?.toolOutput as any)?.displayName).toBe("Priya Admin");
      expect((toolExec?.toolOutput as any)?.activeUniversity).toBe(harness.env.univA.name);
    });

    // -----------------------------------------------------------
    // Turn 2: Club Discovery (list_clubs)
    // -----------------------------------------------------------
    it("Turn 2: discovers active technical clubs filtered within caller's university", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Discover active technical clubs",
              needsClarification: false,
              suggestedTools: ["list_clubs"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_list_clubs_1",
                name: "list_clubs",
                arguments: { category: "TECHNICAL" },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "Here are the active technical clubs: AI & Robotics Club and Coding Society.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 220, completionTokens: 35, totalTokens: 255 },
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Show me active technical clubs in the university.",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(finalText).toContain("AI & Robotics Club");
      expect(finalText).toContain("Coding Society");

      const toolExec = await harness.adminPrisma.toolExecution.findFirst({
        where: { agentRunId: result.agentRunId, toolName: "list_clubs" },
      });
      expect(toolExec?.isSuccess).toBe(true);
      const items = (toolExec?.toolOutput as any)?.items || [];
      expect(items.some((c: any) => c.name === "AI & Robotics Club")).toBe(true);
      expect(items.some((c: any) => c.name === "Coding Society")).toBe(true);
      // Ensure cultural club or foreign club was not returned
      expect(items.some((c: any) => c.name === "Industrial Design Club")).toBe(false);
      expect(items.some((c: any) => c.name === "Foreign AI Lab")).toBe(false);
    });

    // -----------------------------------------------------------
    // Turn 3: Contextual Club Detail (get_club)
    // -----------------------------------------------------------
    it("Turn 3: retrieves resolved club detail by contextual entity reference", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Inspect details of AI & Robotics Club",
              needsClarification: false,
              suggestedTools: ["get_club"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_get_club_1",
                name: "get_club",
                arguments: { club: { kind: "name", name: "AI & Robotics Club" } },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "AI & Robotics Club is the premier student organization for Artificial Intelligence and Autonomous Robotics research, affiliated with Computer Science & Engineering.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 240, completionTokens: 40, totalTokens: 280 },
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Tell me more about the AI & Robotics Club.",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(finalText).toContain("AI & Robotics Club");

      const toolExec = await harness.adminPrisma.toolExecution.findFirst({
        where: { agentRunId: result.agentRunId, toolName: "get_club" },
      });
      expect(toolExec?.isSuccess).toBe(true);
      expect((toolExec?.toolOutput as any)?.slug).toBe("ai-robotics-club");
      expect((toolExec?.toolOutput as any)?.category).toBe("TECHNICAL");
    });

    // -----------------------------------------------------------
    // Turn 4: Academic Calendar Verification (check_academic_calendar)
    // -----------------------------------------------------------
    it("Turn 4: reads academic calendar events for December 2026 (exams & holidays)", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Check exams and holidays in December 2026",
              needsClarification: false,
              suggestedTools: ["check_academic_calendar"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_academic_calendar_1",
                name: "check_academic_calendar",
                arguments: {
                  startDate: "2026-12-01",
                  endDate: "2026-12-31",
                },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "In December 2026, the End Semester Examinations are scheduled from Dec 5 to Dec 15, followed by the Winter Break from Dec 20 to Dec 31.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 260, completionTokens: 50, totalTokens: 310 },
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Are there any exams or holidays in December 2026?",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(finalText).toContain("End Semester Examinations");
      expect(finalText).toContain("Winter Break");

      const toolExec = await harness.adminPrisma.toolExecution.findFirst({
        where: { agentRunId: result.agentRunId, toolName: "check_academic_calendar" },
      });
      expect(toolExec?.isSuccess).toBe(true);
      const events = (toolExec?.toolOutput as any)?.items || [];
      expect(events.length).toBeGreaterThanOrEqual(2);
      expect(events.some((e: any) => e.eventType === "EXAM")).toBe(true);
      expect(events.some((e: any) => e.eventType === "HOLIDAY")).toBe(true);
    });

    // -----------------------------------------------------------
    // Turn 5: Directory Lookup with Strict PII Masking (find_people)
    // -----------------------------------------------------------
    it("Turn 5: searches directory with strict PII masking in model observation", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Search campus directory for colleague Rahul",
              needsClarification: false,
              suggestedTools: ["find_people"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_find_people_1",
                name: "find_people",
                arguments: { query: "Rahul" },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "I found Rahul Sharma in the Computer Science & Engineering department. Contact details are masked in AI view for privacy.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 250, completionTokens: 40, totalTokens: 290 },
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Find contact details for Rahul in the Computer Science department.",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(finalText).toContain("Rahul Sharma");

      const toolExec = await harness.adminPrisma.toolExecution.findFirst({
        where: { agentRunId: result.agentRunId, toolName: "find_people" },
      });
      expect(toolExec?.isSuccess).toBe(true);
      const people = (toolExec?.toolOutput as any)?.items || [];
      expect(people.length).toBeGreaterThanOrEqual(1);
      const rahul = people.find((p: any) => p.displayName === "Rahul Sharma");
      expect(rahul).toBeDefined();
      // Crucial PII privacy invariant: email and phone MUST be null in AI tool output
      expect(rahul.email).toBeNull();
      expect(rahul.phone).toBeNull();
    });

    // -----------------------------------------------------------
    // Turn 6: Memory Recording (remember_fact)
    // -----------------------------------------------------------
    it("Turn 6: stores explicit user meeting preference in USER-scoped memory", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Store personal meeting slot preference",
              needsClarification: false,
              suggestedTools: ["remember_fact"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_remember_1",
                name: "remember_fact",
                arguments: {
                  memoryKey: "preferred_meeting_slots",
                  memoryValue: "morning slots (9:00 AM - 11:00 AM)",
                },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "I have saved your preference for morning slots (9:00 AM - 11:00 AM) for all department meetings.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 210, completionTokens: 35, totalTokens: 245 },
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Remember that I prefer morning slots for all department meetings.",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(finalText).toContain("morning slots");

      const toolExec = await harness.adminPrisma.toolExecution.findFirst({
        where: { agentRunId: result.agentRunId, toolName: "remember_fact" },
      });
      expect(toolExec?.isSuccess).toBe(true);

      // Verify persistent memory record
      const memory = await harness.adminPrisma.agentMemory.findFirst({
        where: {
          universityId: harness.env.univA.id,
          membershipId: harness.env.personas.admin.membership.id,
          scope: MemoryScope.USER,
          memoryKey: "preferred_meeting_slots",
        },
      });
      expect(memory).not.toBeNull();
      expect(memory?.memoryValue).toBe("morning slots (9:00 AM - 11:00 AM)");
    });

    // -----------------------------------------------------------
    // Turn 7: Memory Recall (Injected Memory Context)
    // -----------------------------------------------------------
    it("Turn 7: automatically injects saved user memory into prompt context for natural recall", async () => {
      // First verify ContextBuilder injects the memory for this prompt
      const contextBuilder = new ContextBuilder();
      const builtContext = await contextBuilder.buildContext({
        principal: harness.env.personas.admin.principal,
        conversationId,
        currentUserMessage: "When should we schedule the committee meeting?",
        specialistIds: ["planner"],
      });

      expect(builtContext.systemInstruction).toContain("AUTHORIZED CONVERSATIONAL MEMORY (UNTRUSTED DATA)");
      expect(builtContext.systemInstruction).toContain("preferred_meeting_slots");
      expect(builtContext.systemInstruction).toContain("morning slots (9:00 AM - 11:00 AM)");

      // Now run turn through AgentRuntime with Mock Gateway returning natural answer referencing recalled memory
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["planner"],
              intent: "Propose meeting schedule respecting user preference",
              needsClarification: false,
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "Based on your saved preference for morning slots (9:00 AM - 11:00 AM), I recommend scheduling the committee meeting at 9:30 AM.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 320, completionTokens: 40, totalTokens: 360 },
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "When should we schedule the committee meeting?",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(finalText).toContain("morning slots (9:00 AM - 11:00 AM)");
      expect(result.stepsExecuted).toBe(0); // Zero tool calls; answered directly from recalled memory context!
    });

    // -----------------------------------------------------------
    // Turn 8: Missing Email Clarification -> Invitation Tool Execution (T2 Gate)
    // -----------------------------------------------------------
    it("Turn 8a: requests clarification when essential invite parameters (email) are missing", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Invite colleague",
              needsClarification: true,
              clarificationPrompt: "Please provide Sarah's email address to prepare the invitation.",
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "Please provide Sarah's email address so I can prepare the faculty advisor invitation.",
            toolCalls: [],
            finishReason: "STOP",
          },
        },
      ]);

      const { result, finalText } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: "Invite Sarah as a faculty advisor.",
      });

      expect(result.status).toBe(AgentRunStatus.COMPLETED);
      expect(result.stepsExecuted).toBe(0);
      expect(finalText).toContain("Sarah's email address");

      // Verify ZERO invitations created
      const inviteCount = await harness.adminPrisma.userInvitation.count({
        where: { universityId: harness.env.univA.id },
      });
      expect(inviteCount).toBe(0);
    });

    it("Turn 8b: pauses at T2 confirmation gate, emits confirmation card, and guarantees ZERO DB mutation", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Invite Sarah as faculty advisor with email",
              needsClarification: false,
              suggestedTools: ["invite_user"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_invite_user_1",
                name: "invite_user",
                arguments: {
                  email: inviteeEmail,
                  roleCode: "FACULTY_ADVISOR",
                  expiresInDays: 7,
                },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
      ]);

      const { result, events } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: `Her email is ${inviteeEmail}.`,
      });

      expect(result.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);
      expect(events.doneEvent?.status).toBe("WAITING_CONFIRMATION");
      expect(events.uiCards.length).toBeGreaterThanOrEqual(1);

      const confCard = events.uiCards.find((c) => c.cardData?.confirmationToken);
      expect(confCard).toBeDefined();
      invitationConfirmationToken = confCard.cardData.confirmationToken;
      expect(invitationConfirmationToken).toBeTruthy();

      // ZERO MUTATION CHECK BEFORE DECISION:
      // Verify NO UserInvitation was created in database!
      const countAfterPending = await harness.adminPrisma.userInvitation.count({
        where: { email: inviteeEmail },
      });
      expect(countAfterPending).toBe(0);

      // Verify NO OutboxEvent was created in database!
      const outboxCount = await harness.adminPrisma.outboxEvent.count({
        where: { universityId: harness.env.univA.id },
      });
      expect(outboxCount).toBe(0);

      // Verify AgentConfirmation row is PENDING
      const storedConf = await harness.adminPrisma.agentConfirmation.findUniqueOrThrow({
        where: { confirmationToken: invitationConfirmationToken },
      });
      expect(storedConf.status).toBe(ConfirmationStatus.PENDING);
      expect((storedConf.toolPayload as any).email).toBe(inviteeEmail);
      expect((storedConf.toolPayload as any).roleCode).toBe("FACULTY_ADVISOR");
    });

    // -----------------------------------------------------------
    // Turn 9: Human Confirmation Decision & Post-Approval Completion
    // -----------------------------------------------------------
    it("Turn 9: commits UserInvitation and Outbox delivery intent upon human approval via HTTP endpoint", async () => {
      // Mock follow-up reasoning turn for after confirmation resumption
      harness.gateway.setTurns([
        {
          expectedSlot: "REASONING",
          response: {
            text: `The invitation for ${inviteeEmail} has been confirmed and queued for delivery.`,
            toolCalls: [],
            finishReason: "STOP",
          },
        },
      ]);

      const res = await request(harness.app)
        .post(`/api/confirmations/${invitationConfirmationToken}/decide`)
        .set("Authorization", harness.env.personas.admin.bearerHeader)
        .send({ decision: "CONFIRM" });

      expect(res.status).toBe(200);
      expect(res.body.isSuccess).toBe(true);
      expect(res.body.decision).toBe("CONFIRM");

      // Verify AgentConfirmation status in DB
      const confInDb = await harness.adminPrisma.agentConfirmation.findUniqueOrThrow({
        where: { confirmationToken: invitationConfirmationToken },
      });
      expect(confInDb.status).toBe(ConfirmationStatus.CONFIRMED);

      // Verify UserInvitation is now created in DB!
      const createdInvite = await harness.adminPrisma.userInvitation.findFirst({
        where: { email: inviteeEmail },
      });
      expect(createdInvite).not.toBeNull();
      expect(createdInvite?.role).toBe("FACULTY_ADVISOR");

      // Verify OutboxEvent is now queued in DB!
      const outbox = await harness.adminPrisma.outboxEvent.findFirst({
        where: {
          aggregateType: "UserInvitation",
          aggregateId: createdInvite?.id,
        },
      });
      expect(outbox).not.toBeNull();
      expect(outbox?.status).toBe("PENDING");

      // Verify confirmation card message UI payload was updated to CONFIRMED
      const cardMessage = await harness.adminPrisma.message.findFirst({
        where: {
          conversationId,
          uiPayload: { path: ["confirmationToken"], equals: invitationConfirmationToken },
        },
      });
      if (cardMessage?.uiPayload) {
        expect((cardMessage.uiPayload as any).status).toBe("CONFIRMED");
      }
    });
  });

  // =============================================================
  // SECTION 2: BRANCHING SCENARIOS, IDEMPOTENCY & REPLAY
  // =============================================================

  describe("Section 2: Branching Scenarios, Idempotency & Replay", () => {
    it("Replay Protection: re-submitting confirmation decision returns cached outcome without duplicate records", async () => {
      const replayRes = await request(harness.app)
        .post(`/api/confirmations/${invitationConfirmationToken}/decide`)
        .set("Authorization", harness.env.personas.admin.bearerHeader)
        .send({ decision: "CONFIRM" });

      expect(replayRes.status).toBe(200);
      expect(replayRes.body.isSuccess).toBe(true);

      // Ensure NO duplicate UserInvitation was created
      const count = await harness.adminPrisma.userInvitation.count({
        where: { email: inviteeEmail },
      });
      expect(count).toBe(1);

      // Ensure NO duplicate OutboxEvent was created
      const outboxCount = await harness.adminPrisma.outboxEvent.count({
        where: {
          aggregateType: "UserInvitation",
          universityId: harness.env.univA.id,
        },
      });
      expect(outboxCount).toBe(1);
    });

    it("Human Rejection: user REJECT decision cancels the run and prevents database mutation", async () => {
      const rejectEmail = `rejected.invite.${harness.env.suffix}@univ-a.ac.in`;

      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["admin"],
              intent: "Invite rejected user",
              needsClarification: false,
              suggestedTools: ["invite_user"],
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "",
            toolCalls: [
              {
                id: "call_invite_reject_1",
                name: "invite_user",
                arguments: {
                  email: rejectEmail,
                  roleCode: "STUDENT",
                  expiresInDays: 7,
                },
              },
            ],
            finishReason: "TOOL_CALL",
          },
        },
      ]);

      const { result, events } = await harness.executeTurn({
        principal: harness.env.personas.admin.principal,
        conversationId,
        userMessage: `Invite ${rejectEmail} as a student.`,
      });

      expect(result.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);
      const confCard = events.uiCards.find((c) => c.cardData?.confirmationToken);
      expect(confCard).toBeDefined();
      const rejectToken = confCard.cardData.confirmationToken;

      // Human issues REJECT decision
      const rejectRes = await request(harness.app)
        .post(`/api/confirmations/${rejectToken}/decide`)
        .set("Authorization", harness.env.personas.admin.bearerHeader)
        .send({ decision: "REJECT", remarks: "Unauthorized student candidate" });

      expect(rejectRes.status).toBe(200);
      expect(rejectRes.body.decision).toBe("REJECT");
      expect(rejectRes.body.isSuccess).toBe(false);

      // Verify AgentConfirmation is REJECTED
      const confInDb = await harness.adminPrisma.agentConfirmation.findUniqueOrThrow({
        where: { confirmationToken: rejectToken },
      });
      expect(confInDb.status).toBe(ConfirmationStatus.REJECTED);

      // Verify AgentRun is CANCELLED
      const runInDb = await harness.adminPrisma.agentRun.findUniqueOrThrow({
        where: { id: result.agentRunId },
      });
      expect(runInDb.status).toBe(AgentRunStatus.CANCELLED);

      // Verify NO UserInvitation was created
      const count = await harness.adminPrisma.userInvitation.count({
        where: { email: rejectEmail },
      });
      expect(count).toBe(0);
    });

    it("Confirmation Expiry: expired confirmation (past TTL) flips status to EXPIRED and throws", async () => {
      // Create an expired confirmation fixture in database
      const expiredConf = await harness.adminPrisma.agentConfirmation.create({
        data: {
          universityId: harness.env.univA.id,
          conversationId,
          agentRunId: (await harness.adminPrisma.agentRun.findFirstOrThrow({ where: { conversationId } })).id,
          toolName: "invite_user",
          riskTier: RiskTier.T2,
          toolPayload: { email: "expired@univ-a.ac.in", roleCode: "STUDENT" },
          payloadHash: "fake-expired-hash-0123456789abcdef0123456789abcdef",
          confirmationToken: `expired-token-${harness.env.suffix}`,
          status: ConfirmationStatus.PENDING,
          summary: { title: "Expired invitation" },
          expiresAt: new Date(Date.now() - 60_000), // 1 minute in the past
        },
      });

      await expect(
        AgentConfirmationService.decideConfirmation({
          tokenOrId: expiredConf.confirmationToken,
          decision: "CONFIRM",
          decidedByMembershipId: harness.env.personas.admin.membership.id,
          universityId: harness.env.univA.id,
        }),
      ).rejects.toThrow(ConfirmationExpiredError);
    });

    it("Conversation Reload & Reconstruction: reloads full chronological history with tool executions and UI cards", async () => {
      const messages = await withTenantContext(
        harness.env.univA.id,
        async (tx) => {
          return tx.message.findMany({
            where: { conversationId },
            orderBy: { createdAt: "asc" },
          });
        },
        { userId: harness.env.personas.admin.user.id, membershipId: harness.env.personas.admin.membership.id },
      );

      expect(messages.length).toBeGreaterThanOrEqual(10);
      // Verify sequence starts with user questions and assistant replies
      expect(messages[0]?.senderType).toBe(MessageSenderType.USER);
      expect(messages[1]?.senderType).toBe(MessageSenderType.AGENT);

      // Verify UI cards are present in messages
      const cards = messages.filter((m) => m.uiPayload !== null);
      expect(cards.length).toBeGreaterThanOrEqual(2);
    });
  });

  // =============================================================
  // SECTION 3: MULTI-TENANT ISOLATION & AUTHORIZATION BOUNDARIES
  // =============================================================

  describe("Section 3: Multi-Tenant Isolation & Authorization Boundaries", () => {
    it("Cross-Tenant Isolation: foreign user cannot access or stream Univ A conversation", async () => {
      const res = await request(harness.app)
        .post(`/api/conversations/${conversationId}/stream`)
        .set("Authorization", harness.env.personas.foreign.bearerHeader)
        .send({ content: "Malicious cross-tenant attempt" });

      expect(res.status).toBe(404);
    });

    it("Unauthorized Invitation Rejection: student cannot execute invite_user", async () => {
      await expect(
        harness.toolRegistry.execute({
          name: "invite_user",
          principal: harness.env.personas.student.principal,
          input: { email: `forbidden.${harness.env.suffix}@univ-a.ac.in`, roleCode: "STUDENT" },
        }),
      ).rejects.toThrow(PolicyDenialError);
    });

    it("Multi-University Context Switching: dual-membership user cleanly switches active university context", async () => {
      // User Dev Dual starts in Univ A
      expect(harness.env.personas.dual.principalUnivA.universityId).toBe(harness.env.univA.id);

      // Executes switch_university tool to Univ B
      const switchResult = await harness.toolRegistry.execute({
        name: "switch_university",
        principal: harness.env.personas.dual.principalUnivA,
        input: { targetMembershipId: harness.env.personas.dual.membershipUnivB.id },
      });

      expect(switchResult.status).toBe("SUCCESS");
      if (switchResult.status !== "SUCCESS") throw new Error("Expected switch success");
      expect((switchResult.data as any).university.id).toBe(harness.env.univB.id);

      // Verify in Univ B, user can see Univ B club and cannot see Univ A club
      const univBClubs = await harness.toolRegistry.execute({
        name: "list_clubs",
        principal: harness.env.personas.dual.principalUnivB,
        input: {},
      });

      expect(univBClubs.status).toBe("SUCCESS");
      if (univBClubs.status !== "SUCCESS") throw new Error("Expected list clubs success");
      const clubItems = (univBClubs.data as any).items || [];
      expect(clubItems.some((c: any) => c.slug === "foreign-ai-lab")).toBe(true);
      expect(clubItems.some((c: any) => c.slug === "ai-robotics-club")).toBe(false);
    });
  });

  // =============================================================
  // SECTION 4: RUN INSPECTOR OBSERVABILITY FOR GOLDEN CONVERSATIONS
  // =============================================================

  describe("Section 4: Run Inspector Observability & Telemetry", () => {
    it("observes accurate metrics, specialist attribution, and sanitized tool logs for golden turns", async () => {
      const agentMessage = await harness.adminPrisma.message.findFirstOrThrow({
        where: {
          conversationId,
          senderType: MessageSenderType.AGENT,
        },
        orderBy: { createdAt: "desc" },
      });

      const inspection = await RunInspectorService.inspectMessageRun({
        principal: harness.env.personas.admin.principal,
        conversationId,
        messageId: agentMessage.id,
      });

      expect(inspection.messageId).toBe(agentMessage.id);
      expect(inspection.runs.length).toBeGreaterThanOrEqual(1);
      const runInspection = inspection.runs[0]!;
      expect(runInspection.modelName).toBe("mock-reasoning-v1");
      expect(runInspection.provider).toBe("mock");
      expect(runInspection.specialists).toBeDefined();

      // Verify HTTP Route returns 200 OK
      const httpRes = await request(harness.app)
        .get(`/api/conversations/${conversationId}/messages/${agentMessage.id}/run-inspector`)
        .set("Authorization", harness.env.personas.admin.bearerHeader);

      expect(httpRes.status).toBe(200);
      expect(httpRes.body.status).toBe("ok");
      expect(httpRes.body.runs).toHaveLength(inspection.runs.length);

      // Student is forbidden from inspecting run
      await expect(
        RunInspectorService.inspectMessageRun({
          principal: harness.env.personas.student.principal,
          conversationId,
          messageId: agentMessage.id,
        }),
      ).rejects.toThrow(RunInspectorForbiddenError);

      // Foreign user gets 404 Not Found
      await expect(
        RunInspectorService.inspectMessageRun({
          principal: harness.env.personas.foreign.principal,
          conversationId,
          messageId: agentMessage.id,
        }),
      ).rejects.toThrow(RunInspectorNotFoundError);
    });
  });

  // =============================================================
  // SECTION 5: LIVE HTTP SSE STREAMING INTEGRATION TURN
  // =============================================================

  describe("Section 5: Live HTTP SSE Streaming Integration Turn", () => {
    it("streams conversational agent turn via HTTP SSE endpoint with thoughts and text deltas", async () => {
      harness.gateway.setTurns([
        {
          expectedSlot: "FAST",
          response: {
            text: JSON.stringify({
              specialistIds: ["planner"],
              intent: "Guidelines check via streaming",
              needsClarification: false,
            }),
          },
        },
        {
          expectedSlot: "REASONING",
          response: {
            text: "All university onboarding steps and directory tools have been successfully verified.",
            toolCalls: [],
            finishReason: "STOP",
            usage: { promptTokens: 150, completionTokens: 30, totalTokens: 180 },
          },
        },
      ]);

      const streamRes = await request(harness.app)
        .post(`/api/conversations/${conversationId}/stream`)
        .set("Authorization", harness.env.personas.admin.bearerHeader)
        .send({ content: "Summarize the onboarding readiness." });

      expect(streamRes.status).toBe(200);
      expect(streamRes.headers["content-type"]).toContain("text/event-stream");

      const parsedEvents = parseSseEvents(streamRes.text);
      expect(parsedEvents.some((e) => e.event === "thought")).toBe(true);
      expect(parsedEvents.some((e) => e.event === "text_delta")).toBe(true);
      const done = parsedEvents.find((e) => e.event === "done");
      expect(done).toBeDefined();
      expect(done?.data.status).toBe("COMPLETED");
    });
  });
});
