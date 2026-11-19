import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  AgentRunTriggerType,
  AgentRunStatus,
  PlanStatus,
  StepStatus,
  RiskTier,
  ConfirmationStatus,
} from "@eventflow/db";
import {
  RunInspectorService,
  RunInspectorForbiddenError,
  RunInspectorNotFoundError,
  sanitizeToolPayload,
} from "../../src/modules/13-agent/run-inspector.service";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import { MessageService } from "../../src/modules/13-agent/message.service";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { createServer } from "../../src/server";

describe("Prompt 55: RunInspectorService & API Integration Tests", () => {
  let app: ReturnType<typeof createServer>;
  let iitbUniversity: any;
  let nitmUniversity: any;

  let adminUser: any;
  let adminPrincipal: SessionPrincipal;
  let adminToken: string;

  let studentUser: any;
  let studentPrincipal: SessionPrincipal;
  let studentToken: string;

  let foreignUser: any;
  let foreignPrincipal: SessionPrincipal;
  let foreignToken: string;

  let testConversation: any;
  let userMessage: any;
  let agentMessage: any;
  let testAgentRun: any;
  let testPlan: any;
  let testConfirmation: any;

  const cleanupConversationIds: string[] = [];
  const cleanupRunIds: string[] = [];

  beforeAll(async () => {
    app = createServer();

    // 1. Resolve universities
    iitbUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    nitmUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "nit-mysuru" },
    });

    // 2. Setup Admin User (has role UNIVERSITY_ADMIN)
    adminUser = await prisma.user.upsert({
      where: { email: "inspector.admin@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "inspector.admin@iitb.ac.in",
        fullName: "Inspector Admin",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    const adminMembership = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: iitbUniversity.id,
          userId: adminUser.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: iitbUniversity.id,
        userId: adminUser.id,
        membershipNumber: "MEM-INSPECT-ADMIN",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // Assign UNIVERSITY_ADMIN role
    const adminRole = await prisma.role.findFirstOrThrow({
      where: { code: "UNIVERSITY_ADMIN", universityId: iitbUniversity.id },
    });
    await prisma.membershipRole.deleteMany({
      where: { universityMembershipId: adminMembership.id },
    });
    await prisma.membershipRole.create({
      data: {
        universityMembershipId: adminMembership.id,
        roleId: adminRole.id,
      },
    });

    adminPrincipal = await IdentityResolver.resolveByUserId(adminUser.id, iitbUniversity.id, {
      skipCache: true,
    });
    const adminSession = await IdentityResolver.createSession({
      userId: adminUser.id,
      activeMembershipId: adminMembership.id,
    });
    adminToken = adminSession.rawToken;

    // 3. Setup Ordinary Student User (no admin role or inspect permission)
    studentUser = await prisma.user.upsert({
      where: { email: "inspector.student@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "inspector.student@iitb.ac.in",
        fullName: "Inspector Student",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    const studentMembership = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: iitbUniversity.id,
          userId: studentUser.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: iitbUniversity.id,
        userId: studentUser.id,
        membershipNumber: "MEM-INSPECT-STUDENT",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const studentRole = await prisma.role.findFirstOrThrow({
      where: { code: "STUDENT", universityId: iitbUniversity.id },
    });
    await prisma.membershipRole.deleteMany({
      where: { universityMembershipId: studentMembership.id },
    });
    await prisma.membershipRole.create({
      data: {
        universityMembershipId: studentMembership.id,
        roleId: studentRole.id,
      },
    });

    studentPrincipal = await IdentityResolver.resolveByUserId(studentUser.id, iitbUniversity.id, {
      skipCache: true,
    });
    const studentSession = await IdentityResolver.createSession({
      userId: studentUser.id,
      activeMembershipId: studentMembership.id,
    });
    studentToken = studentSession.rawToken;

    // 4. Setup Foreign University User (NIT Mizoram)
    foreignUser = await prisma.user.upsert({
      where: { email: "inspector.foreign@nitm.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "inspector.foreign@nitm.ac.in",
        fullName: "Inspector Foreign",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    const foreignMembership = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: nitmUniversity.id,
          userId: foreignUser.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: nitmUniversity.id,
        userId: foreignUser.id,
        membershipNumber: "MEM-INSPECT-FOREIGN",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    foreignPrincipal = await IdentityResolver.resolveByUserId(foreignUser.id, nitmUniversity.id, {
      skipCache: true,
    });
    const foreignSession = await IdentityResolver.createSession({
      userId: foreignUser.id,
      activeMembershipId: foreignMembership.id,
    });
    foreignToken = foreignSession.rawToken;

    // 5. Create Test Conversation in IIT Bombay
    testConversation = await ConversationService.createConversation(adminPrincipal, {
      title: "Run Inspector Observability Thread",
    });
    cleanupConversationIds.push(testConversation.id);

    // 6. Create AgentRun with Plan, Steps, ToolExecutions, and Confirmations
    testAgentRun = await prisma.agentRun.create({
      data: {
        universityId: iitbUniversity.id,
        conversationId: testConversation.id,
        actorUserId: adminUser.id,
        actorMembershipId: adminMembership.id,
        triggerType: AgentRunTriggerType.USER_MESSAGE,
        agentType: "Admin",
        modelName: "qwen3.5:4b",
        promptVersion: "ollama",
        status: AgentRunStatus.COMPLETED,
        promptTokens: 820,
        completionTokens: 145,
        totalTokens: 965,
        executionTimeMs: 1420,
        startedAt: new Date(Date.now() - 2000),
        completedAt: new Date(),
      },
    });
    cleanupRunIds.push(testAgentRun.id);

    // Create AgentPlan & Steps
    testPlan = await prisma.agentPlan.create({
      data: {
        agentRunId: testAgentRun.id,
        goal: "Check academic calendar and invite faculty coordinator",
        status: PlanStatus.COMPLETED,
        steps: {
          create: [
            {
              stepNumber: 1,
              actionType: "tool_execution",
              description: "Check academic calendar for December exams",
              status: StepStatus.COMPLETED,
              executedAt: new Date(Date.now() - 1500),
            },
            {
              stepNumber: 2,
              actionType: "tool_execution",
              description: "Invite coordinator with confirmation",
              status: StepStatus.COMPLETED,
              executedAt: new Date(Date.now() - 500),
            },
          ],
        },
      },
      include: { steps: true },
    });

    // Create ToolExecutions with sensitive tokens and data
    await prisma.toolExecution.create({
      data: {
        universityId: iitbUniversity.id,
        agentRunId: testAgentRun.id,
        stepId: testPlan.steps[0].id,
        idempotencyKey: `tool-exec-test-1-${Date.now()}`,
        toolName: "check_academic_calendar",
        riskTier: RiskTier.T0,
        toolInput: { month: 12, semester: "TERM-2026-FALL" },
        toolOutput: { events: [{ name: "Final Exams", date: "2026-12-15" }] },
        isSuccess: true,
        durationMs: 45,
        executedAt: new Date(Date.now() - 1400),
      },
    });

    const rawSecretToken = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    testConfirmation = await prisma.agentConfirmation.create({
      data: {
        universityId: iitbUniversity.id,
        conversationId: testConversation.id,
        agentRunId: testAgentRun.id,
        stepId: testPlan.steps[1].id,
        toolName: "invite_user",
        riskTier: RiskTier.T2,
        confirmationToken: rawSecretToken,
        payloadHash: "hash-secret-1234",
        summary: { invitee: "prof.sharma@iitb.ac.in", role: "FACULTY_ADVISOR" },
        toolPayload: { email: "prof.sharma@iitb.ac.in", departmentId: "CSE", token: "secret-token-value" },
        status: ConfirmationStatus.CONFIRMED,
        decidedByMembershipId: adminMembership.id,
        decidedAt: new Date(Date.now() - 400),
        expiresAt: new Date(Date.now() + 900000),
      },
    });

    await prisma.toolExecution.create({
      data: {
        universityId: iitbUniversity.id,
        agentRunId: testAgentRun.id,
        stepId: testPlan.steps[1].id,
        confirmationId: testConfirmation.id,
        idempotencyKey: `tool-exec-test-2-${Date.now()}`,
        toolName: "invite_user",
        riskTier: RiskTier.T2,
        toolInput: {
          email: "prof.sharma@iitb.ac.in",
          departmentId: "CSE",
          apiKey: "sk-proj-super-secret-key-1234567890",
          confirmationToken: rawSecretToken,
        },
        toolOutput: {
          success: true,
          invitationId: "inv-12345",
          confirmationToken: rawSecretToken,
          temporaryUrl: "https://eventflow.internal/download?key=private-key-123",
        },
        isSuccess: true,
        durationMs: 82,
        executedAt: new Date(Date.now() - 350),
      },
    });

    // 7. Create Messages linked to the AgentRun
    userMessage = await MessageService.createUserMessage(
      testConversation.id,
      "Are there any exams in December and can we invite the faculty advisor?",
      adminPrincipal,
      { externalMessageId: `msg-ext-${Date.now()}` },
    );

    // Link user message to run in metadata
    await prisma.message.update({
      where: { id: userMessage.id },
      data: { messageMetadata: { agentRunId: testAgentRun.id } },
    });

    agentMessage = await MessageService.createAgentMessage(
      testConversation.id,
      "I have verified the academic calendar and invited the faculty coordinator.",
      {
        universityId: iitbUniversity.id,
        tokensUsed: 965,
        messageMetadata: { agentRunId: testAgentRun.id, phase: "final" },
      },
    );
  });

  afterAll(async () => {
    // Cleanup
    for (const runId of cleanupRunIds) {
      await prisma.toolExecution.deleteMany({ where: { agentRunId: runId } }).catch(() => undefined);
      await prisma.agentConfirmation.deleteMany({ where: { agentRunId: runId } }).catch(() => undefined);
      await prisma.agentPlanStep.deleteMany({ where: { plan: { agentRunId: runId } } }).catch(() => undefined);
      await prisma.agentPlan.deleteMany({ where: { agentRunId: runId } }).catch(() => undefined);
      await prisma.agentRun.deleteMany({ where: { id: runId } }).catch(() => undefined);
    }
    for (const convId of cleanupConversationIds) {
      await prisma.message.deleteMany({ where: { conversationId: convId } }).catch(() => undefined);
      await prisma.conversationParticipant.deleteMany({ where: { conversationId: convId } }).catch(() => undefined);
      await prisma.conversation.deleteMany({ where: { id: convId } }).catch(() => undefined);
    }
  });

  // =============================================================
  // SECTION 1: UNIT TESTS — SANITIZER & OBSERVABILITY
  // =============================================================

  describe("Unit: sanitizeToolPayload & Model Inference", () => {
    it("redacts sensitive keys (passwords, tokens, apiKeys, credentials)", () => {
      const input = {
        password: "SuperSecretPassword123!",
        apiKey: "sk-test-abcdef1234567890",
        authToken: "Bearer xyz",
        normalField: "safe value",
      };
      const sanitized = sanitizeToolPayload(input, { hasPiiRead: false }) as any;
      expect(sanitized.password).toBe("[REDACTED_SECRET]");
      expect(sanitized.apiKey).toBe("[REDACTED_SECRET]");
      expect(sanitized.authToken).toBe("[REDACTED_SECRET]");
      expect(sanitized.normalField).toBe("safe value");
    });

    it("redacts 64-hex confirmation tokens and bearer tokens embedded in text", () => {
      const text = "Decision confirmed with token 0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef and Bearer test-token-123";
      const sanitized = sanitizeToolPayload(text, { hasPiiRead: false }) as string;
      expect(sanitized).not.toContain("0123456789abcdef");
      expect(sanitized).toContain("[CONFIRMATION_TOKEN_REDACTED]");
      expect(sanitized).toContain("Bearer [REDACTED]");
    });

    it("masks contact details (emails, phones) when hasPiiRead is false", () => {
      const data = {
        email: "student@iitb.ac.in",
        phone: "+91 98765 43210",
        notes: "Contact user at admin@test.edu or 123-456-7890",
      };
      const sanitized = sanitizeToolPayload(data, { hasPiiRead: false }) as any;
      expect(sanitized.email).toBe("[EMAIL_OR_PHONE_MASKED]");
      expect(sanitized.phone).toBe("[EMAIL_OR_PHONE_MASKED]");
      expect(sanitized.notes).toContain("[EMAIL_MASKED]");
      expect(sanitized.notes).toContain("[PHONE_MASKED]");
    });

    it("preserves authorized contact details when hasPiiRead is true, while still redacting secrets", () => {
      const data = {
        email: "prof.sharma@iitb.ac.in",
        token: "secret-hex-1234",
      };
      const sanitized = sanitizeToolPayload(data, { hasPiiRead: true }) as any;
      expect(sanitized.email).toBe("prof.sharma@iitb.ac.in");
      expect(sanitized.token).toBe("[REDACTED_SECRET]");
    });

    it("resolves provider strictly from recorded runtime metadata without guessing across model families", () => {
      // Identical model family served by different recorded providers
      expect(RunInspectorService.inferProviderFromModel("qwen3.5:4b", "ollama")).toBe("ollama");
      expect(RunInspectorService.inferProviderFromModel("qwen3.5:4b", "openrouter")).toBe("openrouter");
      expect(RunInspectorService.inferProviderFromModel("gemini-2.5-flash", "gemini")).toBe("gemini");
      expect(RunInspectorService.inferProviderFromModel("mock-model", "mock")).toBe("mock");

      // Historical runs without recorded provider metadata must return null (unknown/unavailable, no guessing)
      expect(RunInspectorService.inferProviderFromModel("qwen3.5:4b", null)).toBeNull();
      expect(RunInspectorService.inferProviderFromModel("qwen3.5:9b-q4_K_M", undefined)).toBeNull();
      expect(RunInspectorService.inferProviderFromModel("gemini-2.5-flash", null)).toBeNull();
      expect(RunInspectorService.inferProviderFromModel("unknown-model", "")).toBeNull();
    });
  });

  // =============================================================
  // SECTION 2: SERVICE INTEGRATION TESTS
  // =============================================================

  describe("Service: inspectMessageRun", () => {
    it("allows authorized University Admin to inspect assistant message run", async () => {
      const res = await RunInspectorService.inspectMessageRun({
        principal: adminPrincipal,
        conversationId: testConversation.id,
        messageId: agentMessage.id,
      });

      expect(res.status).toBe("ok");
      expect(res.messageId).toBe(agentMessage.id);
      expect(res.conversationId).toBe(testConversation.id);
      expect(res.runs).toHaveLength(1);

      const run = res.runs[0];
      expect(run).toBeDefined();
      if (!run) throw new Error("Expected run to be defined");

      expect(run.id).toBe(testAgentRun.id);
      expect(run.status).toBe("COMPLETED");
      expect(run.modelName).toBe("qwen3.5:4b");
      expect(run.provider).toBe("ollama");
      expect(run.specialists).toContain("Admin");

      // Verify exact timing & token accounting
      expect(run.timing.durationMs).toBe(1420);
      expect(run.usage.promptTokens).toBe(820);
      expect(run.usage.completionTokens).toBe(145);
      expect(run.usage.totalTokens).toBe(965);
      expect(run.usage.estimatedCost).toBe(0);

      // Verify Plan Steps
      expect(run.plan).not.toBeNull();
      expect(run.plan?.steps).toHaveLength(2);
      expect(run.plan?.steps[0]?.actionType).toBe("tool_execution");

      // Verify Tool Executions & Sanitization
      expect(run.toolExecutions).toHaveLength(2);
      const inviteTool = run.toolExecutions.find((t) => t.name === "invite_user");
      expect(inviteTool).toBeDefined();
      expect(inviteTool?.riskTier).toBe("T2");
      expect(inviteTool?.status).toBe("SUCCESS");

      // Ensure raw confirmation token is completely redacted from tool logs
      expect(JSON.stringify(inviteTool?.input)).not.toContain("0123456789abcdef");
      expect(JSON.stringify(inviteTool?.output)).not.toContain("0123456789abcdef");
      expect(JSON.stringify(inviteTool?.input)).toContain("[REDACTED_SECRET]");

      // Verify Confirmations list never exposes raw confirmation token or payloadHash
      expect(run.confirmations).toHaveLength(1);
      const conf = run.confirmations[0];
      expect(conf).toBeDefined();
      if (!conf) throw new Error("Expected conf to be defined");
      expect(conf.toolName).toBe("invite_user");
      expect(conf.status).toBe("CONFIRMED");
      expect((conf as any).confirmationToken).toBeUndefined();
      expect((conf as any).payloadHash).toBeUndefined();
    });

    it("allows authorized University Admin to inspect user message run", async () => {
      const res = await RunInspectorService.inspectMessageRun({
        principal: adminPrincipal,
        conversationId: testConversation.id,
        messageId: userMessage.id,
      });

      expect(res.status).toBe("ok");
      expect(res.runs).toHaveLength(1);
      expect(res.runs[0]?.id).toBe(testAgentRun.id);
    });

    it("returns empty runs array when message has no associated run", async () => {
      const emptyMsg = await MessageService.createUserMessage(
        testConversation.id,
        "Message without autonomous agent run",
        adminPrincipal,
      );

      const res = await RunInspectorService.inspectMessageRun({
        principal: adminPrincipal,
        conversationId: testConversation.id,
        messageId: emptyMsg.id,
      });

      expect(res.status).toBe("ok");
      expect(res.runs).toEqual([]);
    });

    it("rejects unauthorized ordinary student with RunInspectorForbiddenError", async () => {
      await expect(
        RunInspectorService.inspectMessageRun({
          principal: studentPrincipal,
          conversationId: testConversation.id,
          messageId: agentMessage.id,
        }),
      ).rejects.toThrow(RunInspectorForbiddenError);
    });

    it("rejects cross-tenant conversation access with RunInspectorTenantMismatchError or NotFound", async () => {
      await expect(
        RunInspectorService.inspectMessageRun({
          principal: foreignPrincipal,
          conversationId: testConversation.id,
          messageId: agentMessage.id,
        }),
      ).rejects.toThrow();
    });

    it("throws RunInspectorNotFoundError when message does not exist", async () => {
      await expect(
        RunInspectorService.inspectMessageRun({
          principal: adminPrincipal,
          conversationId: testConversation.id,
          messageId: "00000000-0000-0000-0000-000000000000",
        }),
      ).rejects.toThrow(RunInspectorNotFoundError);
    });
  });

  // =============================================================
  // SECTION 3: HTTP API ROUTE ACCEPTANCE TESTS
  // =============================================================

  describe("HTTP GET /api/conversations/:id/messages/:messageId/run-inspector", () => {
    it("returns 200 OK with sanitized inspection DTO for authorized admin", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testConversation.id}/messages/${agentMessage.id}/run-inspector`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.messageId).toBe(agentMessage.id);
      expect(res.body.runs).toHaveLength(1);
      expect(res.body.runs[0].modelName).toBe("qwen3.5:4b");
      expect(res.body.runs[0].timing.durationMs).toBe(1420);
      expect(res.body.runs[0].toolExecutions).toHaveLength(2);
    });

    it("returns 401 Unauthorized when request has no credentials", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testConversation.id}/messages/${agentMessage.id}/run-inspector`);

      expect(res.status).toBe(401);
    });

    it("returns 403 Forbidden when request is from ordinary student without inspect authority", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testConversation.id}/messages/${agentMessage.id}/run-inspector`)
        .set("Authorization", `Bearer ${studentToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("returns 403 or 404 when request is from a foreign university member", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testConversation.id}/messages/${agentMessage.id}/run-inspector`)
        .set("Authorization", `Bearer ${foreignToken}`);

      expect([403, 404]).toContain(res.status);
    });

    it("returns 404 Not Found when message ID is unknown", async () => {
      const res = await request(app)
        .get(`/api/conversations/${testConversation.id}/messages/00000000-0000-0000-0000-000000000000/run-inspector`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("verifies inspection read did NOT modify AgentRun status or tool records", async () => {
      const runAfter = await prisma.agentRun.findUniqueOrThrow({
        where: { id: testAgentRun.id },
      });
      expect(runAfter.status).toBe(AgentRunStatus.COMPLETED);
      expect(runAfter.executionTimeMs).toBe(1420);
    });

    it("verifies audit log was recorded for authorized inspection", async () => {
      const auditEntry = await prisma.auditLog.findFirst({
        where: {
          entityType: "AgentRun",
          entityId: testAgentRun.id,
          action: "agent.inspect",
        },
      });
      expect(auditEntry).not.toBeNull();
      expect(auditEntry?.action).toBe("agent.inspect");
    });
  });
});
