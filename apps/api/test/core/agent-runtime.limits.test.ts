import { describe, it, expect, beforeAll } from "vitest";
import { z } from "zod";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  AgentRunStatus,
  RiskTier,
} from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { AgentRuntime } from "../../src/core/agent-runtime";
import {
  ExecutionTimeoutError,
  AgentRunCancelledError,
  AgentRunAlreadyActiveError,
} from "../../src/core/agent-runtime.types";
import { TenantQuotaService, TenantQuotaExceededError } from "../../src/core/quota.service";

describe("AgentRuntime Limits, Deadlines & Concurrency Suite (Prompt 48)", () => {
  let univ: any;
  let user: any;
  let membership: any;
  let principal: SessionPrincipal;
  let conv: any;

  beforeAll(async () => {
    univ = await prisma.university.create({
      data: {
        name: `BITS Goa Limits Test ${Date.now()}`,
        slug: `bits-goa-lim-${Date.now()}`,
        code: `BG-LIM-${Date.now()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    user = await prisma.user.create({
      data: {
        email: `limits.user.${Date.now()}@domain.edu`,
        passwordHash: "hash-lim-123",
        fullName: "Karan Limits",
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
    principal = await IdentityResolver.resolve(sess.rawToken);

    conv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title: "Limits Thread",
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

  // =============================================================
  // 1. EIGHT-STEP TOOL EXECUTION GUARD (SECTION 13)
  // =============================================================

  it("enforces maximum 8 tool steps per run, halting additional proposed tools", async () => {
    let callCount = 0;

    const toolRegistry = new ToolRegistry();
    toolRegistry.register({
      name: "search_events",
      specialist: "planner",
      description: "Searches events",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({
        query: z.string(),
      }),
      execute: async () => {
        callCount++;
        return { count: callCount, items: [] };
      },
    });

    const mockGateway = new MockLlmGateway({ toolRegistry });
    // Propose 10 tool calls in a single model turn
    const proposedTenCalls = [];
    for (let i = 1; i <= 10; i++) {
      proposedTenCalls.push({
        id: `call_search_${i}`,
        name: "search_events",
        arguments: { query: `batch-${i}` },
      });
    }

    mockGateway.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Heavy search loop",
            needsClarification: false,
            suggestedTools: ["search_events"],
          }),
        },
      },
      // Model proposes 10 tool calls in batch
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: proposedTenCalls,
          finishReason: "TOOL_CALL",
        },
      },
      // Summary turn after 8-step budget reached
      {
        expectedSlot: "REASONING",
        response: {
          text: "Completed 8 event searches. The 8-step safety limit was reached.",
          toolCalls: [],
          finishReason: "STOP",
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockGateway,
      toolRegistry,
    });

    const result = await runtime.executeTurn({
      principal,
      conversationId: conv.id,
      userMessage: "Run continuous searches across all 10 batches",
    });

    // Invariant: Exactly 8 tool executions allowed!
    expect(callCount).toBe(8);
    expect(result.stepsExecuted).toBe(8);
    expect(result.status).toBe(AgentRunStatus.COMPLETED);

    // Verify DB AgentPlanStep count is exactly 8
    const stepsInDb = await prisma.agentPlanStep.findMany({
      where: { plan: { agentRunId: result.agentRunId } },
    });
    expect(stepsInDb.length).toBe(8);

    // 9th and 10th calls were never executed
    expect(callCount).not.toBe(10);
  });

  // =============================================================
  // 2. 45-SECOND WALL-CLOCK GUARD (SECTION 14)
  // =============================================================

  it("enforces monotonic active execution deadline, failing closed on timeout", async () => {
    const mockGateway = new MockLlmGateway();
    // Simulate a slow LLM operation that exceeds configured deadline
    mockGateway.setTurns([
      {
        expectedSlot: "FAST",
        delayMs: 300, // 300ms delay while deadline is set to 100ms
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Slow request",
            needsClarification: false,
          }),
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockGateway,
    });

    await expect(
      runtime.executeTurn(
        {
          principal,
          conversationId: conv.id,
          userMessage: "Test timeout guard",
        },
        { deadlineMs: 100 }, // 100ms deadline allows run creation before timing out
      ),
    ).rejects.toThrow(ExecutionTimeoutError);

    // Verify the AgentRun in DB was recorded with FAILED status and TIMEOUT message
    let failedRun = await prisma.agentRun.findFirst({
      where: {
        conversationId: conv.id,
        status: AgentRunStatus.FAILED,
      },
      orderBy: { createdAt: "desc" },
    });
    for (let i = 0; i < 10 && !failedRun?.errorMessage; i++) {
      await new Promise((r) => setTimeout(r, 100));
      failedRun = await prisma.agentRun.findFirst({
        where: {
          conversationId: conv.id,
          status: AgentRunStatus.FAILED,
        },
        orderBy: { createdAt: "desc" },
      });
    }

    expect(failedRun).toBeDefined();
    expect(failedRun?.errorMessage).toContain("deadline");
  });

  // =============================================================
  // 3. CANCELLATION / CLIENT DISCONNECT (SECTION 32)
  // =============================================================

  it("handles AbortSignal cancellation cleanly and records CANCELLED run status", async () => {
    const controller = new AbortController();
    const mockGateway = new MockLlmGateway();
    mockGateway.setTurns([
      {
        expectedSlot: "FAST",
        delayMs: 300,
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Cancelled request",
            needsClarification: false,
          }),
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockGateway,
    });

    const execution = runtime.executeTurn(
      {
        principal,
        conversationId: conv.id,
        userMessage: "Cancel me mid-flight",
      },
      { signal: controller.signal },
    );

    // The first model call starts only after the RUNNING AgentRun is committed.
    // Synchronize on that boundary instead of assuming a timer duration.
    await expect.poll(() => mockGateway.getCallCount(), { timeout: 5000, interval: 20 }).toBeGreaterThan(0);
    controller.abort();

    await expect(execution).rejects.toThrow();

    // Verify AgentRun marked as CANCELLED in DB
    const cancelledRun = await prisma.agentRun.findFirst({
      where: {
        conversationId: conv.id,
        status: AgentRunStatus.CANCELLED,
      },
      orderBy: { createdAt: "desc" },
    });

    expect(cancelledRun).toBeDefined();
    expect(cancelledRun?.status).toBe(AgentRunStatus.CANCELLED);
  });

  // =============================================================
  // 4. TENANT DAILY AI QUOTA (SECTION 15)
  // =============================================================

  it("enforces tenant daily AI quota and rejects execution when quota is exhausted", async () => {
    // Set daily quota limit to 100 tokens, then exhaust it
    await TenantQuotaService.updateQuotaConfig(univ.id, {
      dailyTokenLimit: 100,
      dailySpendCapPaise: 1000n,
    });

    await TenantQuotaService.recordUsage({
      universityId: univ.id,
      promptTokens: 80,
      completionTokens: 30, // Total 110 tokens -> exceeds 100 limit!
    });

    const quotaConv = await prisma.conversation.create({
      data: {
        universityId: univ.id,
        activeMembershipId: membership.id,
        title: "Quota Thread",
      },
    });
    await prisma.conversationParticipant.create({
      data: {
        conversationId: quotaConv.id,
        userId: user.id,
        universityMembershipId: membership.id,
        role: "OWNER",
      },
    });
    const runtime = new AgentRuntime();

    await expect(
      runtime.executeTurn({
        principal,
        conversationId: quotaConv.id,
        userMessage: "Can you plan my event?",
      }),
    ).rejects.toThrow(TenantQuotaExceededError);

    // Reset quota for subsequent tests
    await TenantQuotaService.resetDailyUsage(univ.id);
  });

  // =============================================================
  // 5. CONCURRENT RUN SERIALIZATION (SECTION 7)
  // =============================================================

  it("blocks concurrent agent runs on the same conversation when one is actively in flight", async () => {
    // Create a mock active run for this conversation
    const activeRun = await prisma.agentRun.create({
      data: {
        universityId: univ.id,
        conversationId: conv.id,
        actorUserId: principal.userId,
        actorMembershipId: principal.membershipId,
        triggerType: "USER_MESSAGE",
        agentType: "planner",
        modelName: "mock-reasoning-v1",
        status: AgentRunStatus.RUNNING,
        startedAt: new Date(),
        heartbeatAt: new Date(), // Active heartbeat right now
      },
    });

    const runtime = new AgentRuntime();

    // Attempting another turn on the same conversation must throw AgentRunAlreadyActiveError
    await expect(
      runtime.executeTurn({
        principal,
        conversationId: conv.id,
        userMessage: "Concurrent message",
      }),
    ).rejects.toThrow(AgentRunAlreadyActiveError);

    // Clean up active run so conversation is unblocked
    await prisma.agentRun.update({
      where: { id: activeRun.id },
      data: { status: AgentRunStatus.COMPLETED, completedAt: new Date() },
    });
  });
});
