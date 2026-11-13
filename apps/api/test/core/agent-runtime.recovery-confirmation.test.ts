import { describe, it, expect, beforeAll } from "vitest";
import { z } from "zod";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  AgentRunStatus,
  PlanStatus,
  StepStatus,
  RiskTier,
  ConfirmationStatus,
  MessageSenderType,
} from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { SpecialistRegistry } from "../../src/specialists/specialist.registry";
import { AgentRuntime } from "../../src/core/agent-runtime";
import {
  AgentConfirmationService,
  ConfirmationPayloadTamperedError,
} from "../../src/core/confirmation.service";

describe("AgentRuntime Recovery Confirmation Resumption Suite (Prompt 49)", () => {
  let univ: any;
  let user: any;
  let membership: any;
  let principal: SessionPrincipal;

  beforeAll(async () => {
    univ = await prisma.university.create({
      data: {
        name: `IIT Madras Confirmation Recovery ${Date.now()}`,
        slug: `iitm-conf-rec-${Date.now()}`,
        code: `IITM-REC-${Date.now()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    user = await prisma.user.create({
      data: {
        email: `conf.recovery.${Date.now()}@domain.edu`,
        passwordHash: "hash-conf-123",
        fullName: "Kavita TestApprover",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    membership = await prisma.universityMembership.create({
      data: {
        universityId: univ.id,
        userId: user.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const sess = await IdentityResolver.createSession({
      userId: user.id,
      activeMembershipId: membership.id,
      ttlSeconds: 3600,
    });
    const basePrincipal = await IdentityResolver.resolve(sess.rawToken);
    principal = {
      ...basePrincipal,
      roles: ["ORGANIZER"],
      permissions: ["event.create", "event.read", "event.update"],
      clubMemberships: [],
      hasRole: (r: string) => r === "ORGANIZER" || basePrincipal.hasRole(r),
      hasPermission: (p: string) =>
        ["event.create", "event.read", "event.update"].includes(p) || basePrincipal.hasPermission(p),
    };
  });

  async function createTestConversation(title: string) {
    const conv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title,
      },
    });
    await prisma.conversationParticipant.create({
      data: {
        conversationId: conv.id,
        userId: user.id,
        universityMembershipId: membership.id,
        role: "OWNER",
      },
    });
    return conv;
  }

  it("1. active pending confirmation keeps run paused (still_awaiting_confirmation)", async () => {
    const conv = await createTestConversation("Pending Conf Thread");
    const runtime = new AgentRuntime();

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
      },
    });

    const payload = { venueId: "auditorium-main", timeSlot: "10:00" };
    const payloadHash = AgentConfirmationService.computePayloadHash(payload);

    const conf = await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        agentRunId: run.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: payload,
        payloadHash,
        confirmationToken: `tok-pending-${Date.now()}`,
        status: ConfirmationStatus.PENDING,
        summary: { title: "Confirm venue booking" },
        expiresAt: new Date(Date.now() + 600_000), // 10m future
      },
    });

    const result = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(result.recoveryOutcome).toBe("still_awaiting_confirmation");
    expect(result.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);
    expect(result.confirmationId).toBe(conf.id);

    // Verify run remains in AWAITING_CONFIRMATION in DB
    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);
  });

  it("2. expired confirmation flips status to EXPIRED and cancels the run (expired_confirmation)", async () => {
    const conv = await createTestConversation("Expired Conf Thread");
    const runtime = new AgentRuntime();

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Book auditorium",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    const step = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 1,
        actionType: "book_venue",
        description: "Book auditorium",
        inputParams: { venueId: "auditorium-main" },
        status: StepStatus.AWAITING_CONFIRMATION,
      },
    });

    const payload = { venueId: "auditorium-main" };
    const payloadHash = AgentConfirmationService.computePayloadHash(payload);

    const conf = await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        agentRunId: run.id,
        stepId: step.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: payload,
        payloadHash,
        confirmationToken: `tok-expired-${Date.now()}`,
        status: ConfirmationStatus.PENDING,
        summary: { title: "Confirm booking" },
        expiresAt: new Date(Date.now() - 60_000), // expired 1m ago!
      },
    });

    const result = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(result.recoveryOutcome).toBe("expired_confirmation");
    expect(result.status).toBe(AgentRunStatus.CANCELLED);

    // Confirmation must be marked EXPIRED in DB
    const checkConf = await prisma.agentConfirmation.findUniqueOrThrow({ where: { id: conf.id } });
    expect(checkConf.status).toBe(ConfirmationStatus.EXPIRED);

    // Step must be marked FAILED
    const checkStep = await prisma.agentPlanStep.findUniqueOrThrow({ where: { id: step.id } });
    expect(checkStep.status).toBe(StepStatus.FAILED);

    // Run must be marked CANCELLED
    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.CANCELLED);
  });

  it("3. rejected confirmation fails the step and cancels the run (rejected_confirmation)", async () => {
    const conv = await createTestConversation("Rejected Conf Thread");
    const runtime = new AgentRuntime();

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Book auditorium",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    const step = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 1,
        actionType: "book_venue",
        description: "Book auditorium",
        inputParams: { venueId: "auditorium-main" },
        status: StepStatus.AWAITING_CONFIRMATION,
      },
    });

    const payload = { venueId: "auditorium-main" };
    const payloadHash = AgentConfirmationService.computePayloadHash(payload);

    const conf = await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        agentRunId: run.id,
        stepId: step.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: payload,
        payloadHash,
        confirmationToken: `tok-rejected-${Date.now()}`,
        status: ConfirmationStatus.REJECTED,
        summary: { title: "Confirm booking" },
        expiresAt: new Date(Date.now() + 300_000),
      },
    });

    const result = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(result.recoveryOutcome).toBe("rejected_confirmation");
    expect(result.status).toBe(AgentRunStatus.CANCELLED);

    const checkStep = await prisma.agentPlanStep.findUniqueOrThrow({ where: { id: step.id } });
    expect(checkStep.status).toBe(StepStatus.FAILED);

    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.CANCELLED);
  });

  it("4. confirmed T2 action verifies payload hash, executes tool exactly once, and completes", async () => {
    const conv = await createTestConversation("Confirmed T2 Thread");

    const mockLlm = new MockLlmGateway({
      turns: [
        {
          response: {
            text: "Your booking for the main auditorium has been confirmed.",
            usage: { promptTokens: 250, completionTokens: 30, totalTokens: 280, cachedTokens: 0, reasoningTokens: 0 },
          },
        },
      ],
    });

    let toolExecCount = 0;
    const toolRegistry = new ToolRegistry();
    toolRegistry.register({
      name: "book_venue",
      specialist: "logistics",
      description: "Book a campus venue",
      riskTier: RiskTier.T2,
      zodInputSchema: z.object({ venueId: z.string() }),
      execute: async (_principal, _input) => {
        toolExecCount++;
        return { bookingId: "book-12345", venueId: "auditorium-main", confirmed: true };
      },
    });

    const specialistRegistry = new SpecialistRegistry();
    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
      specialistRegistry,
    });

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: "planner",
        modelName: "mock-reasoning-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
        startedAt: new Date(Date.now() - 30_000),
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Reserve the auditorium",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    const step = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 1,
        actionType: "book_venue",
        description: "Book auditorium",
        inputParams: { venueId: "auditorium-main" },
        status: StepStatus.AWAITING_CONFIRMATION,
      },
    });

    const payload = { venueId: "auditorium-main" };
    const payloadHash = AgentConfirmationService.computePayloadHash(payload);

    await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        agentRunId: run.id,
        stepId: step.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: payload,
        payloadHash,
        confirmationToken: `tok-confirmed-${Date.now()}`,
        status: ConfirmationStatus.CONFIRMED,
        decidedByMembershipId: membership.id,
        summary: { title: "Confirm booking" },
        expiresAt: new Date(Date.now() + 600_000),
      },
    });

    const result = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(result.recoveryOutcome).toBe("resumed_completed");
    expect(result.status).toBe(AgentRunStatus.COMPLETED);
    expect(toolExecCount).toBe(1);

    const checkStep = await prisma.agentPlanStep.findUniqueOrThrow({ where: { id: step.id } });
    expect(checkStep.status).toBe(StepStatus.COMPLETED);

    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.COMPLETED);
  });

  it("5. confirmed T2 action reuses existing ToolExecution without double execution", async () => {
    const conv = await createTestConversation("No Double Execution Thread");

    const mockLlm = new MockLlmGateway({
      turns: [
        {
          response: {
            text: "Your auditorium booking is confirmed.",
            usage: { promptTokens: 100, completionTokens: 20, totalTokens: 120, cachedTokens: 0, reasoningTokens: 0 },
          },
        },
      ],
    });

    let toolExecCount = 0;
    const toolRegistry = new ToolRegistry();
    toolRegistry.register({
      name: "book_venue",
      specialist: "logistics",
      description: "Book a campus venue",
      riskTier: RiskTier.T2,
      zodInputSchema: z.object({ venueId: z.string() }),
      execute: async () => {
        toolExecCount++;
        return { bookingId: "book-12345" };
      },
    });

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
      specialistRegistry: new SpecialistRegistry(),
    });

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: "planner",
        modelName: "mock-reasoning-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
        startedAt: new Date(Date.now() - 30_000),
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Reserve the auditorium",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    const step = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 1,
        actionType: "book_venue",
        description: "Book auditorium",
        inputParams: { venueId: "auditorium-main" },
        status: StepStatus.AWAITING_CONFIRMATION,
      },
    });

    const payload = { venueId: "auditorium-main" };
    const payloadHash = AgentConfirmationService.computePayloadHash(payload);

    const conf = await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        agentRunId: run.id,
        stepId: step.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: payload,
        payloadHash,
        confirmationToken: `tok-already-exec-${Date.now()}`,
        status: ConfirmationStatus.CONFIRMED,
        summary: { title: "Confirm booking" },
        expiresAt: new Date(Date.now() + 600_000),
      },
    });

    // ToolExecution already happened before the crash!
    await prisma.toolExecution.create({
      data: {
        universityId: univ.id,
        agentRunId: run.id,
        stepId: step.id,
        confirmationId: conf.id,
        idempotencyKey: `tool_exec:${conf.id}`,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolInput: payload,
        toolOutput: { bookingId: "book-12345", cached: true },
        isSuccess: true,
        durationMs: 45,
      },
    });

    const result = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(result.recoveryOutcome).toBe("resumed_completed");
    expect(result.status).toBe(AgentRunStatus.COMPLETED);

    // CRITICAL: Tool was NOT executed again!
    expect(toolExecCount).toBe(0);

    const checkStep = await prisma.agentPlanStep.findUniqueOrThrow({ where: { id: step.id } });
    expect(checkStep.status).toBe(StepStatus.COMPLETED);
  });

  it("6. detects confirmation payload tampering and throws ConfirmationPayloadTamperedError", async () => {
    const conv = await createTestConversation("Tampered Conf Thread");
    const runtime = new AgentRuntime();

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: "planner",
        modelName: "mock-reasoning-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
        startedAt: new Date(Date.now() - 30_000),
      },
    });

    const originalPayload = { venueId: "auditorium-main", costPaise: 50000 };
    const originalHash = AgentConfirmationService.computePayloadHash(originalPayload);

    // Tampered payload in DB: cost was altered!
    const tamperedPayload = { venueId: "auditorium-main", costPaise: 5000000 };

    await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        agentRunId: run.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: tamperedPayload, // modified!
        payloadHash: originalHash, // hash does not match modified payload!
        confirmationToken: `tok-tampered-${Date.now()}`,
        status: ConfirmationStatus.CONFIRMED,
        summary: { title: "Confirm booking" },
        expiresAt: new Date(Date.now() + 600_000),
      },
    });

    await expect(runtime.resumeRun(run.id, { callerPrincipal: principal })).rejects.toThrow(
      ConfirmationPayloadTamperedError,
    );

    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.FAILED);
    expect(checkRun.errorMessage).toContain("hash mismatch");
  });
});
