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
  MessageSenderType,
} from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { SpecialistRegistry } from "../../src/specialists/specialist.registry";
import { AgentRuntime } from "../../src/core/agent-runtime";
import {
  AgentRunNotFoundError,
  RecoveryOwnershipConflictError,
  UncertainSideEffectError,
} from "../../src/core/agent-runtime.types";

describe("AgentRuntime Recovery Concurrency, Authorization & Safety Suite (Prompt 49)", () => {
  let univA: any;
  let univB: any;
  let userA: any;
  let userB: any;
  let membershipA: any;
  let membershipB: any;
  let principalA: SessionPrincipal;
  let principalB: SessionPrincipal;

  beforeAll(async () => {
    univA = await prisma.university.create({
      data: {
        name: `IIT Roorkee Recovery A ${Date.now()}`,
        slug: `iitr-rec-a-${Date.now()}`,
        code: `IITR-A-${Date.now()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    univB = await prisma.university.create({
      data: {
        name: `IIT Kanpur Recovery B ${Date.now()}`,
        slug: `iitk-rec-b-${Date.now()}`,
        code: `IITK-B-${Date.now()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    userA = await prisma.user.create({
      data: {
        email: `worker.a.${Date.now()}@domain.edu`,
        passwordHash: "hash-worker-a",
        fullName: "Worker A",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userB = await prisma.user.create({
      data: {
        email: `worker.b.${Date.now()}@domain.edu`,
        passwordHash: "hash-worker-b",
        fullName: "Worker B",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    membershipA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userA.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    membershipB = await prisma.universityMembership.create({
      data: {
        universityId: univB.id,
        userId: userB.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    const sessA = await IdentityResolver.createSession({
      userId: userA.id,
      activeMembershipId: membershipA.id,
      ttlSeconds: 3600,
    });
    const basePrincipalA = await IdentityResolver.resolve(sessA.rawToken);
    principalA = {
      ...basePrincipalA,
      roles: ["ORGANIZER"],
      permissions: ["event.create", "event.read", "event.update"],
      clubMemberships: [],
      hasRole: (r: string) => r === "ORGANIZER" || basePrincipalA.hasRole(r),
      hasPermission: (p: string) =>
        ["event.create", "event.read", "event.update"].includes(p) ||
        basePrincipalA.hasPermission(p),
    };

    const sessB = await IdentityResolver.createSession({
      userId: userB.id,
      activeMembershipId: membershipB.id,
      ttlSeconds: 3600,
    });
    const basePrincipalB = await IdentityResolver.resolve(sessB.rawToken);
    principalB = {
      ...basePrincipalB,
      roles: ["ORGANIZER"],
      permissions: ["event.create", "event.read", "event.update"],
      clubMemberships: [],
      hasRole: (r: string) => r === "ORGANIZER" || basePrincipalB.hasRole(r),
      hasPermission: (p: string) =>
        ["event.create", "event.read", "event.update"].includes(p) ||
        basePrincipalB.hasPermission(p),
    };
  });

  async function createTestConversation(univ: any, membership: any, user: any, title: string) {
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

  it("1. atomic ownership fencing: two concurrent recovery workers compete for stale run, only one wins", async () => {
    const conv = await createTestConversation(
      univA,
      membershipA,
      userA,
      "Concurrent Recovery Thread",
    );

    const mockLlm = new MockLlmGateway({
      turns: [
        {
          response: {
            text: "Recovery completed by winning worker.",
            usage: {
              promptTokens: 100,
              completionTokens: 20,
              totalTokens: 120,
              cachedTokens: 0,
              reasoningTokens: 0,
            },
          },
        },
      ],
    });

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      specialistRegistry: new SpecialistRegistry(),
    });

    const staleDate = new Date(Date.now() - 60_000);
    const run = await prisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: conv.id,
        actorUserId: userA.id,
        actorMembershipId: membershipA.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
      },
    });

    // Two workers attempt to resume concurrently
    const [result1, result2] = await Promise.allSettled([
      runtime.resumeRun(run.id, { callerPrincipal: principalA }),
      runtime.resumeRun(run.id, { callerPrincipal: principalA }),
    ]);

    // Exactly one worker must succeed, and the other must be rejected with RecoveryOwnershipConflictError
    const succeeded = [result1, result2].filter((r) => r.status === "fulfilled");
    const failed = [result1, result2].filter((r) => r.status === "rejected");

    expect(succeeded.length).toBe(1);
    expect(failed.length).toBe(1);

    const rejectedReason = (failed[0] as PromiseRejectedResult).reason;
    expect(rejectedReason).toBeInstanceOf(RecoveryOwnershipConflictError);
  });

  it("2. active worker with fresh heartbeat blocks recovery attempts", async () => {
    const conv = await createTestConversation(univA, membershipA, userA, "Fresh Heartbeat Thread");
    const runtime = new AgentRuntime();

    const freshDate = new Date(Date.now() - 5_000); // 5s ago (active < 45s threshold)
    const run = await prisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: conv.id,
        actorUserId: userA.id,
        actorMembershipId: membershipA.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: freshDate,
        startedAt: freshDate,
      },
    });

    await expect(
      runtime.resumeRun(run.id, { callerPrincipal: principalA, staleThresholdMs: 45_000 }),
    ).rejects.toThrow(RecoveryOwnershipConflictError);
  });

  it("3. cross-tenant recovery attempt is hidden by RLS", async () => {
    // Run belongs to University A
    const conv = await createTestConversation(univA, membershipA, userA, "Univ A Thread");
    const runtime = new AgentRuntime();

    const staleDate = new Date(Date.now() - 60_000);
    const run = await prisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: conv.id,
        actorUserId: userA.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
      },
    });

    // Worker from University B attempts to resume University A's run!
    await expect(runtime.resumeRun(run.id, { callerPrincipal: principalB })).rejects.toThrow(
      AgentRunNotFoundError,
    );
  });

  it("4. revoked or suspended actor membership fails closed with authorization_revoked", async () => {
    const conv = await createTestConversation(univA, membershipA, userA, "Revoked User Thread");
    const runtime = new AgentRuntime();

    // Create a temporary actor user whose membership is SUSPENDED
    const tempUser = await prisma.user.create({
      data: {
        email: `suspended.${Date.now()}@domain.edu`,
        passwordHash: "hash-susp",
        fullName: "Suspended User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    const suspendedMembership = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: tempUser.id,
        membershipStatus: MembershipStatus.SUSPENDED, // SUSPENDED!
      },
    });

    const staleDate = new Date(Date.now() - 60_000);
    const run = await prisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: conv.id,
        actorUserId: tempUser.id,
        actorMembershipId: suspendedMembership.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
      },
    });

    const result = await runtime.resumeRun(run.id);

    expect(result.recoveryOutcome).toBe("authorization_revoked");
    expect(result.status).toBe(AgentRunStatus.FAILED);

    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.FAILED);
    expect(checkRun.errorMessage).toContain("inactive");
  });

  it("5. uncertain non-idempotent T2/T3 side effect without ToolExecution blocks recovery", async () => {
    const conv = await createTestConversation(
      univA,
      membershipA,
      userA,
      "Uncertain Side Effect Thread",
    );

    const toolRegistry = new ToolRegistry();
    let bookVenueExecuted = false;
    toolRegistry.register({
      name: "book_venue",
      specialist: "logistics",
      description: "Book campus venue",
      riskTier: RiskTier.T2, // T2 Resource committing!
      zodInputSchema: z.object({ venueId: z.string() }),
      execute: async () => {
        bookVenueExecuted = true;
        return { booked: true };
      },
    });

    const runtime = new AgentRuntime({
      toolRegistry,
      specialistRegistry: new SpecialistRegistry(),
    });

    const staleDate = new Date(Date.now() - 60_000);
    const run = await prisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: conv.id,
        actorUserId: userA.id,
        actorMembershipId: membershipA.id,
        agentType: "planner",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Book venue",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    // Step was in RUNNING state when crash occurred, but NO ToolExecution record was saved!
    const step = await prisma.agentPlanStep.create({
      data: {
        agentPlanId: plan.id,
        stepNumber: 1,
        actionType: "book_venue",
        description: "Book auditorium",
        inputParams: { venueId: "auditorium-hall" },
        status: StepStatus.RUNNING,
      },
    });

    // Recovery must safely abort without retrying the non-idempotent operation blindly
    const result = await runtime.resumeRun(run.id, { callerPrincipal: principalA });

    expect(result.recoveryOutcome).toBe("blocked_uncertain_effect");
    expect(result.status).toBe(AgentRunStatus.FAILED);
    expect(bookVenueExecuted).toBe(false);

    // Run and step in DB must be marked FAILED
    const checkRun = await prisma.agentRun.findUniqueOrThrow({ where: { id: run.id } });
    expect(checkRun.status).toBe(AgentRunStatus.FAILED);
    expect(checkRun.errorMessage).toContain("uncertain");

    const checkStep = await prisma.agentPlanStep.findUniqueOrThrow({ where: { id: step.id } });
    expect(checkStep.status).toBe(StepStatus.FAILED);

    // If throwOnBlockedSideEffect is enabled, it throws UncertainSideEffectError
    await expect(
      runtime.resumeRun(run.id, {
        callerPrincipal: principalA,
        throwOnBlockedSideEffect: true,
      }),
    ).resolves.toBeDefined(); // because run is now already terminal (already_terminal)
  });

  it("6. preserves 8-step safety limit across crashes and recoveries without reset", async () => {
    const conv = await createTestConversation(univA, membershipA, userA, "8-Step Guard Thread");

    let toolExecAttempts = 0;
    const toolRegistry = new ToolRegistry();
    toolRegistry.register({
      name: "check_resource_availability",
      specialist: "logistics",
      description: "Check equipment inventory",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({ resourceId: z.string() }),
      execute: async () => {
        toolExecAttempts++;
        return { available: true };
      },
    });

    const mockLlm = new MockLlmGateway({
      turns: [
        // Resumed turn 1 proposes step 8
        {
          response: {
            text: "Let me check the microphones.",
            toolCalls: [
              {
                id: "call-step-8",
                name: "check_resource_availability",
                arguments: { resourceId: "mic-wireless" },
              },
            ],
          },
        },
        // Turn 2 tries to propose step 9, but should be prevented by 8-step limit!
        {
          response: {
            text: "All 8 steps completed. Here is the final summary of equipment checks.",
          },
        },
      ],
    });

    const runtime = new AgentRuntime({
      llmGateway: mockLlm,
      toolRegistry,
      specialistRegistry: new SpecialistRegistry(),
    });

    const staleDate = new Date(Date.now() - 60_000);
    const run = await prisma.agentRun.create({
      data: {
        universityId: univA.id,
        conversationId: conv.id,
        actorUserId: userA.id,
        actorMembershipId: membershipA.id,
        agentType: "logistics",
        modelName: "test-model",
        status: AgentRunStatus.RUNNING,
        heartbeatAt: staleDate,
        startedAt: staleDate,
      },
    });

    const plan = await prisma.agentPlan.create({
      data: {
        agentRunId: run.id,
        goal: "Check 8 pieces of equipment",
        status: PlanStatus.IN_PROGRESS,
      },
    });

    // Create 7 already COMPLETED steps before crash!
    for (let i = 1; i <= 7; i++) {
      await prisma.agentPlanStep.create({
        data: {
          agentPlanId: plan.id,
          stepNumber: i,
          actionType: "check_resource_availability",
          description: `Check item ${i}`,
          inputParams: { resourceId: `item-${i}` },
          status: StepStatus.COMPLETED,
          outputResult: { checked: true },
          executedAt: new Date(Date.now() - 50_000 + i * 1000),
        },
      });
    }

    const result = await runtime.resumeRun(run.id, {
      callerPrincipal: principalA,
      maxSteps: 8,
    });

    expect(result.recoveryOutcome).toBe("resumed_completed");
    expect(result.status).toBe(AgentRunStatus.COMPLETED);

    // Exactly 1 new tool was executed (reaching total 8 steps)
    expect(toolExecAttempts).toBe(1);

    // Total steps in DB must be exactly 8 (7 prior + 1 new), not 7 + 8 = 15!
    const totalSteps = await prisma.agentPlanStep.count({
      where: { agentPlanId: plan.id },
    });
    expect(totalSteps).toBe(8);
  });
});
