import { describe, it, expect, beforeAll } from "vitest";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  AgentRunStatus,
  PlanStatus,
  StepStatus,
  RiskTier,
  MessageSenderType,
} from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { SpecialistRegistry } from "../../src/specialists/specialist.registry";
import { ContextBuilder } from "../../src/core/context-builder";
import { IntentRouter } from "../../src/core/intent-router";
import { AgentRuntime } from "../../src/core/agent-runtime";
import { AgentRunNotFoundError } from "../../src/core/agent-runtime.types";
import { z } from "zod";

describe("AgentRuntime Crash Recovery Suite (Prompt 49)", () => {
  let univ: any;
  let user: any;
  let membership: any;
  let principal: SessionPrincipal;
  let conv: any;

  beforeAll(async () => {
    univ = await prisma.university.create({
      data: {
        name: `IIT Bombay Recovery Test ${Date.now()}`,
        slug: `iitb-rec-${Date.now()}`,
        code: `IITB-REC-${Date.now()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    user = await prisma.user.create({
      data: {
        email: `recovery.user.${Date.now()}@domain.edu`,
        passwordHash: "hash-rec-123",
        fullName: "Ananya TestUser",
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

    conv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title: "Crash Recovery Conversation",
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
  });

  it("recovers an interrupted stale RUNNING run, reconciles completed steps, and finishes the turn", async () => {
    const testConv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title: "Test 1 Conversation",
      },
    });

    await prisma.conversationParticipant.create({
      data: {
        conversationId: testConv.id,
        userId: user.id,
        universityMembershipId: membership.id,
        role: "OWNER",
      },
    });

    // 1. Create Mock LLM returning final answer on reasoning call
    const mockLlm = new MockLlmGateway({
      turns: [
        {
          response: {
            text: "Resumed execution successfully: Room 201 has been booked and your schedule is updated.",
            usage: {
              promptTokens: 300,
              completionTokens: 40,
              totalTokens: 340,
              cachedTokens: 0,
              reasoningTokens: 0,
            },
          },
        },
      ],
    });

    // 2. Setup Tools
    const toolRegistry = new ToolRegistry();
    let readCount = 0;
    toolRegistry.register({
      name: "check_venue_schedule",
      specialist: "logistics",
      description: "Check venue availability",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({ venueId: z.string() }),
      execute: async () => {
        readCount++;
        return { available: true };
      },
    });

    const specialistRegistry = new SpecialistRegistry();
    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
      specialistRegistry,
    });

    // 3. Create user message in conversation
    const userMsg = await prisma.message.create({
      data: {
        conversationId: testConv.id,
        senderType: MessageSenderType.USER,
        senderUserId: user.id,
        senderMembershipId: membership.id,
        content: "Book room 201 for the robotics workshop",
      },
    });

    // 4. Create an AgentRun with stale heartbeat (60s ago)
    const staleDate = new Date(Date.now() - 60_000);
    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: "planner",
        modelName: "mock-reasoning-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
        promptTokens: 200,
        completionTokens: 50,
        totalTokens: 250,
        executionTimeMs: 1500,
      },
    });

    // 5. Create Plan with 2 steps: step 1 COMPLETED, step 2 RUNNING but with ToolExecution already saved
    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: userMsg.content,
        planSummary: "Check schedule and reserve room",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    const step1 = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 1,
        actionType: "check_venue_schedule",
        description: "Check availability",
        inputParams: { venueId: "room-201" },
        status: StepStatus.COMPLETED,
        outputResult: { available: true },
        executedAt: new Date(Date.now() - 55_000),
      },
    });

    const step2 = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 2,
        actionType: "check_venue_schedule",
        description: "Verify second slot",
        inputParams: { venueId: "room-201-evening" },
        status: StepStatus.RUNNING, // interrupted before updating step status!
      },
    });

    // ToolExecution was recorded before crash
    await prisma.toolExecution.create({
      data: {
        universityId: univ.id,
        agentRunId: run.id,
        stepId: step2.id,
        idempotencyKey: `tool:exec:${step2.id}`,
        toolName: "check_venue_schedule",
        riskTier: RiskTier.T0,
        toolInput: { venueId: "room-201-evening" },
        toolOutput: { available: true, slot: "18:00" },
        isSuccess: true,
        durationMs: 50,
      },
    });

    // 6. Resume Run
    const recoveryResult = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(recoveryResult.recoveryOutcome).toBe("resumed_completed");
    expect(recoveryResult.status).toBe(AgentRunStatus.COMPLETED);
    expect(recoveryResult.stepsRecovered).toBe(2);
    expect(recoveryResult.finalMessageId).toBeDefined();

    // Verify step 2 was reconciled to COMPLETED
    const refreshedStep2 = await prisma.agentPlanStep.findUniqueOrThrow({
      where: { id: step2.id },
    });
    expect(refreshedStep2.status).toBe(StepStatus.COMPLETED);

    // Verify step 1 and step 2 were NOT re-executed
    expect(readCount).toBe(0);

    // Verify AgentRun in DB is updated to COMPLETED with accumulated tokens
    const refreshedRun = await prisma.agentRun.findUniqueOrThrow({
      where: { id: run.id },
    });
    expect(refreshedRun.status).toBe(AgentRunStatus.COMPLETED);
    expect(refreshedRun.promptTokens).toBe(200 + 300);
    expect(refreshedRun.completedAt).not.toBeNull();

    // Verify assistant message was created in conversation
    const assistantMsg = await prisma.message.findUniqueOrThrow({
      where: { id: recoveryResult.finalMessageId! },
    });
    expect(assistantMsg.senderType).toBe(MessageSenderType.AGENT);
    expect(assistantMsg.content).toContain("Resumed execution successfully");
  });

  it("returns already_terminal when attempting to resume COMPLETED, FAILED, or CANCELLED runs without replay", async () => {
    const runtime = new AgentRuntime();

    for (const terminalStatus of [
      AgentRunStatus.COMPLETED,
      AgentRunStatus.FAILED,
      AgentRunStatus.CANCELLED,
    ]) {
      const termRun = await prisma.agentRun.create({
        data: {
          universityId: univ.id,
          conversationId: conv.id,
          actorUserId: user.id,
          actorMembershipId: membership.id,
          agentType: "planner",
          modelName: "test-model",
          status: terminalStatus,
          promptTokens: 100,
          completionTokens: 20,
          totalTokens: 120,
          executionTimeMs: 500,
          completedAt: new Date(),
        },
      });

      const result = await runtime.resumeRun(termRun.id);
      expect(result.recoveryOutcome).toBe("already_terminal");
      expect(result.status).toBe(terminalStatus);
      expect(result.stepsExecuted).toBe(0);
      expect(result.tokenUsage.totalTokens).toBe(120);

      // Verify status in DB was unchanged
      const checkRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: termRun.id },
      });
      expect(checkRun.status).toBe(terminalStatus);
    }
  });

  it("throws AgentRunNotFoundError when run ID does not exist", async () => {
    const runtime = new AgentRuntime();
    const fakeId = "00000000-0000-0000-0000-000000000000";
    await expect(runtime.resumeRun(fakeId)).rejects.toThrow(AgentRunNotFoundError);
  });

  it("deduplicates final assistant message if message was already written before crash", async () => {
    const testConv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title: "Test Deduplication Thread",
      },
    });

    const runtime = new AgentRuntime();
    const staleDate = new Date(Date.now() - 50_000);

    const run = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
        promptTokens: 150,
        completionTokens: 30,
        totalTokens: 180,
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Test deduplication",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    // Simulate that the worker created the assistant message before crashing
    const existingMsg = await prisma.message.create({
      data: {
        conversationId: testConv.id,
        senderType: MessageSenderType.AGENT,
        content: "Here is your finished venue booking confirmation.",
        createdAt: new Date(Date.now() - 40_000), // after run.startedAt
      },
    });

    const messageCountBefore = await prisma.message.count({
      where: { conversationId: testConv.id },
    });

    const result = await runtime.resumeRun(run.id, { callerPrincipal: principal });

    expect(result.recoveryOutcome).toBe("resumed_completed");
    expect(result.status).toBe(AgentRunStatus.COMPLETED);
    expect(result.finalMessageId).toBe(existingMsg.id);
    expect(result.stepsExecuted).toBe(0);

    // Message count should NOT have increased!
    const messageCountAfter = await prisma.message.count({
      where: { conversationId: testConv.id },
    });
    expect(messageCountAfter).toBe(messageCountBefore);

    // Plan and Run must be marked COMPLETED in DB
    const refreshedPlan = await prisma.agentPlan.findUniqueOrThrow({ where: { id: plan.id } });
    expect(refreshedPlan.status).toBe(PlanStatus.COMPLETED);
    const refreshedRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(refreshedRun.status).toBe(AgentRunStatus.COMPLETED);
  });

  it("findRecoverableRuns correctly identifies stale running and decided awaiting confirmation runs", async () => {
    const testConv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title: "Test Find Recoverable Thread",
      },
    });

    const runtime = new AgentRuntime();
    const staleDate = new Date(Date.now() - 60_000);
    const freshDate = new Date(Date.now() - 5_000);

    // 1. Stale RUNNING run -> SHOULD be returned
    const staleRun = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
      },
    });

    // 2. Fresh RUNNING run -> should NOT be returned
    await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: freshDate,
        startedAt: freshDate,
      },
    });

    // 3. Awaiting confirmation run with CONFIRMED confirmation -> SHOULD be returned
    const confirmedRun = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
      },
    });
    await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        agentRunId: confirmedRun.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: { venueId: "hall-1" },
        payloadHash: "hash-dummy-1",
        confirmationToken: `tok-dummy-${Date.now()}`,
        status: "CONFIRMED",
        summary: { title: "Confirm venue" },
        expiresAt: new Date(Date.now() + 600_000),
      },
    });

    // 4. Awaiting confirmation with active PENDING confirmation -> should NOT be returned
    const pendingRun = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        actorUserId: user.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.AWAITING_CONFIRMATION,
      },
    });
    await prisma.agentConfirmation.create({
      data: {
        universityId: univ.id,
        conversationId: testConv.id,
        agentRunId: pendingRun.id,
        toolName: "book_venue",
        riskTier: RiskTier.T2,
        toolPayload: { venueId: "hall-2" },
        payloadHash: "hash-dummy-2",
        confirmationToken: `tok-dummy-pending-${Date.now()}`,
        status: "PENDING",
        summary: { title: "Pending venue" },
        expiresAt: new Date(Date.now() + 600_000), // not expired
      },
    });

    const recoverableIds = await runtime.findRecoverableRuns({
      universityId: univ.id,
      staleThresholdMs: 45_000,
    });

    expect(recoverableIds).toContain(staleRun.id);
    expect(recoverableIds).toContain(confirmedRun.id);
    expect(recoverableIds).not.toContain(pendingRun.id);
  });
});
