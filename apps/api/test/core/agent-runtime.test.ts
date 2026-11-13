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
} from "@eventflow/db";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { SpecialistRegistry } from "../../src/specialists/specialist.registry";
import { ContextBuilder } from "../../src/core/context-builder";
import { IntentRouter } from "../../src/core/intent-router";
import { AgentRuntime } from "../../src/core/agent-runtime";
import type {
  AgentEventSink,
  SseThoughtPayload,
  SsePlanUpdatePayload,
  SseToolCallPayload,
  SseTextDeltaPayload,
  SseDonePayload,
} from "../../src/core/agent-runtime.types";

describe("AgentRuntime Functional & Unit Suite (Prompt 48)", () => {
  let univ: any;
  let user: any;
  let membership: any;
  let principal: SessionPrincipal;
  let conv: any;

  beforeAll(async () => {
    univ = await prisma.university.create({
      data: {
        name: `IIT Delhi AgentRuntime Test ${Date.now()}`,
        slug: `iit-delhi-rt-${Date.now()}`,
        code: `IITD-RT-${Date.now()}`,
        timezone: "Asia/Kolkata",
        status: CommonStatus.ACTIVE,
      },
    });

    user = await prisma.user.create({
      data: {
        email: `agent.user.${Date.now()}@domain.edu`,
        passwordHash: "hash-rt-123",
        fullName: "Vikram TestUser",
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
        title: "AgentRuntime Test Thread",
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
  // 1. SIMPLE CONVERSATIONAL TURN (DIRECT ANSWER, NO TOOLS)
  // =============================================================

  it("executes direct answer conversational turn without tool proposals", async () => {
    const mockGateway = new MockLlmGateway();
    mockGateway.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Event guidelines inquiry",
            needsClarification: false,
            confidence: 0.95,
            publicSummary: "Interpreted guidelines inquiry and assigned Planner.",
          }),
        },
      },
      {
        expectedSlot: "REASONING",
        response: {
          text: "Here are the university guidelines for hosting an on-campus technical summit.",
          toolCalls: [],
          finishReason: "STOP",
          publicSummary: "Prepared university guidelines summary.",
          usage: { promptTokens: 200, completionTokens: 40, totalTokens: 240 },
        },
      },
    ]);

    const toolRegistry = new ToolRegistry();
    const runtime = new AgentRuntime({
      llmGateway: mockGateway,
      toolRegistry,
    });

    const thoughts: SseThoughtPayload[] = [];
    const planUpdates: SsePlanUpdatePayload[] = [];
    const textDeltas: string[] = [];
    let doneEvent: SseDonePayload | undefined;

    const eventSink: AgentEventSink = {
      sendThought: (thought, opts) => thoughts.push({ thought, ...opts }),
      sendPlanUpdate: (plan) => planUpdates.push(plan),
      sendTextDelta: (delta) => textDeltas.push(delta),
      sendDone: (done) => {
        doneEvent = done;
      },
    };

    const result = await runtime.executeTurn(
      {
        principal,
        conversationId: conv.id,
        userMessage: "What are the rules for organizing a summit on campus?",
      },
      { eventSink },
    );

    // Verify Result
    expect(result.status).toBe(AgentRunStatus.COMPLETED);
    expect(result.stepsExecuted).toBe(0);
    expect(result.finalMessageId).toBeDefined();
    expect(result.tokenUsage.totalTokens).toBeGreaterThan(0);

    // Verify DB AgentRun Record
    const runInDb = await prisma.agentRun.findUnique({
      where: { id: result.agentRunId },
    });
    expect(runInDb).toBeDefined();
    expect(runInDb?.status).toBe(AgentRunStatus.COMPLETED);
    expect(runInDb?.actorUserId).toBe(principal.userId);
    expect(runInDb?.actorMembershipId).toBe(principal.membershipId);
    expect(runInDb?.universityId).toBe(principal.universityId);
    expect(runInDb?.completedAt).not.toBeNull();

    // Verify DB AgentPlan Record
    const planInDb = await prisma.agentPlan.findFirst({
      where: { agentRunId: result.agentRunId },
    });
    expect(planInDb).toBeDefined();
    expect(planInDb?.status).toBe(PlanStatus.COMPLETED);

    // Verify DB Assistant Message
    const msgInDb = await prisma.message.findUnique({
      where: { id: result.finalMessageId },
    });
    expect(msgInDb).toBeDefined();
    expect(msgInDb?.senderType).toBe("AGENT");
    expect(msgInDb?.content).toContain("university guidelines");

    // Verify SSE Events Emitted
    expect(thoughts.length).toBeGreaterThanOrEqual(1);
    expect(planUpdates.length).toBeGreaterThanOrEqual(1);
    expect(planUpdates.at(-1)?.status).toBe(PlanStatus.COMPLETED);
    expect(textDeltas.join("")).toContain("university guidelines");
    expect(doneEvent).toBeDefined();
    expect(doneEvent?.status).toBe("COMPLETED");
  });

  // =============================================================
  // 2. T0 READ-ONLY TOOL EXECUTION
  // =============================================================

  it("executes single T0 tool call, persists ToolExecution row, and observes output", async () => {
    const toolRegistry = new ToolRegistry();

    // Register check_venue_availability (owned by logistics specialist)
    toolRegistry.register({
      name: "check_venue_availability",
      specialist: "logistics",
      description: "Checks availability for a room or venue",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({
        roomCode: z.string(),
      }),
      execute: async (_principal, input) => {
        return {
          roomCode: input.roomCode,
          available: true,
          slots: ["10:00-12:00", "14:00-16:00"],
        };
      },
    });

    const mockGateway = new MockLlmGateway({ toolRegistry });
    mockGateway.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["logistics"],
            intent: "Check venue availability",
            needsClarification: false,
            suggestedTools: ["check_venue_availability"],
          }),
        },
      },
      // ReAct Loop Iteration 1: Proposes Tool
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_check_room_1",
              name: "check_venue_availability",
              arguments: { roomCode: "AUDITORIUM_A" },
            },
          ],
          finishReason: "TOOL_CALL",
          usage: { promptTokens: 300, completionTokens: 30, totalTokens: 330 },
        },
      },
      // ReAct Loop Iteration 2: After observation, produces final text
      {
        expectedSlot: "REASONING",
        response: {
          text: "Auditorium A is available for booking during slots 10:00-12:00 and 14:00-16:00.",
          toolCalls: [],
          finishReason: "STOP",
          usage: { promptTokens: 400, completionTokens: 50, totalTokens: 450 },
        },
      },
    ]);

    const runtime = new AgentRuntime({
      llmGateway: mockGateway,
      toolRegistry,
    });

    const toolCallsEmitted: SseToolCallPayload[] = [];
    const eventSink: AgentEventSink = {
      sendToolCall: (tc) => toolCallsEmitted.push(tc),
    };

    const result = await runtime.executeTurn(
      {
        principal,
        conversationId: conv.id,
        userMessage: "Is Auditorium A free tomorrow?",
      },
      { eventSink },
    );

    expect(result.status).toBe(AgentRunStatus.COMPLETED);
    expect(result.stepsExecuted).toBe(1);

    // Verify AgentPlanStep in DB
    const stepInDb = await prisma.agentPlanStep.findFirst({
      where: {
        plan: { agentRunId: result.agentRunId },
        stepNumber: 1,
      },
    });
    expect(stepInDb).toBeDefined();
    expect(stepInDb?.status).toBe(StepStatus.COMPLETED);
    expect(stepInDb?.actionType).toBe("check_venue_availability");
    expect((stepInDb?.outputResult as any)?.available).toBe(true);

    // Verify ToolExecution in DB
    const toolExecInDb = await prisma.toolExecution.findFirst({
      where: {
        agentRunId: result.agentRunId,
        toolName: "check_venue_availability",
      },
    });
    expect(toolExecInDb).toBeDefined();
    expect(toolExecInDb?.isSuccess).toBe(true);
    expect(toolExecInDb?.riskTier).toBe(RiskTier.T0);
    expect((toolExecInDb?.toolOutput as any)?.available).toBe(true);

    // Verify Tool Call SSE Events
    expect(toolCallsEmitted.length).toBe(2);
    expect(toolCallsEmitted[0]?.status).toBe("CALLING");
    expect(toolCallsEmitted[1]?.status).toBe("EXECUTED");
    expect((toolCallsEmitted[1]?.output as any)?.available).toBe(true);
  });

  it("finishes the plan after a failed tool attempt is recovered by a later successful attempt", async () => {
    let executeCount = 0;
    const toolRegistry = new ToolRegistry();
    toolRegistry.register({
      name: "check_venue_availability",
      specialist: "logistics",
      description: "Checks availability for a room or venue",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({ roomCode: z.string() }),
      execute: async (_principal, input) => {
        executeCount += 1;
        if (executeCount === 1) throw new Error("Synthetic transient lookup failure.");
        return { roomCode: input.roomCode, available: true };
      },
    });

    const mockGateway = new MockLlmGateway({ toolRegistry });
    mockGateway.setTurns([
      { expectedSlot: "FAST", response: { text: JSON.stringify({ specialistIds: ["logistics"], intent: "Check venue", needsClarification: false, suggestedTools: ["check_venue_availability"] }) } },
      { expectedSlot: "REASONING", response: { text: "", toolCalls: [{ id: "call_venue_fail", name: "check_venue_availability", arguments: { roomCode: "AUDITORIUM_A" } }], finishReason: "TOOL_CALL" } },
      { expectedSlot: "REASONING", response: { text: "", toolCalls: [{ id: "call_venue_retry", name: "check_venue_availability", arguments: { roomCode: "AUDITORIUM_A" } }], finishReason: "TOOL_CALL" } },
      { expectedSlot: "REASONING", response: { text: "Auditorium A is available.", toolCalls: [], finishReason: "STOP" } },
    ]);

    const runtime = new AgentRuntime({ llmGateway: mockGateway, toolRegistry });
    const planUpdates: SsePlanUpdatePayload[] = [];
    let doneEvent: SseDonePayload | undefined;
    const result = await runtime.executeTurn({
      principal,
      conversationId: conv.id,
      userMessage: "Check Auditorium A availability.",
    }, { eventSink: {
      sendPlanUpdate: (plan) => planUpdates.push(plan),
      sendDone: (done) => { doneEvent = done; },
    } });

    expect(result.status).toBe(AgentRunStatus.COMPLETED);
    expect(executeCount).toBe(2);
    expect(planUpdates.at(-1)?.status).toBe(PlanStatus.COMPLETED);
    expect(planUpdates.at(-1)?.steps.map((step) => step.status)).toEqual(["FAILED", "COMPLETED"]);
    expect(doneEvent?.status).toBe("COMPLETED");

    const plan = await prisma.agentPlan.findFirstOrThrow({ where: { agentRunId: result.agentRunId } });
    expect(plan.status).toBe(PlanStatus.COMPLETED);
    const executions = await prisma.toolExecution.findMany({ where: { agentRunId: result.agentRunId } });
    expect(executions.map((execution) => execution.isSuccess)).toEqual([false, true]);
  });

  // =============================================================
  // 3. MULTI-STEP TOOL EXECUTION (SEQUENTIAL REACT LOOP)
  // =============================================================

  it("executes multi-step sequential reasoning loop across multiple tools", async () => {
    const toolRegistry = new ToolRegistry();

    // Register search_events and get_event (both owned by planner specialist)
    toolRegistry.register({
      name: "search_events",
      specialist: "planner",
      description: "Searches published and upcoming events",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({
        query: z.string(),
      }),
      execute: async () => [{ id: "event-robotics-1", title: "Autonomous Robotics Summit" }],
    });

    toolRegistry.register({
      name: "get_event",
      specialist: "planner",
      description: "Gets full event details",
      riskTier: RiskTier.T0,
      zodInputSchema: z.object({
        eventId: z.string(),
      }),
      execute: async () => ({
        id: "event-robotics-1",
        title: "Autonomous Robotics Summit",
        status: "PUBLISHED",
        capacity: 500,
      }),
    });

    const mockGateway = new MockLlmGateway({ toolRegistry });
    mockGateway.setTurns([
      {
        expectedSlot: "FAST",
        response: {
          text: JSON.stringify({
            specialistIds: ["planner"],
            intent: "Search and inspect robotics summit details",
            needsClarification: false,
            suggestedTools: ["search_events", "get_event"],
          }),
        },
      },
      // Iteration 1: Call search_events
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_search_events",
              name: "search_events",
              arguments: { query: "robotics" },
            },
          ],
          finishReason: "TOOL_CALL",
        },
      },
      // Iteration 2: Call get_event
      {
        expectedSlot: "REASONING",
        response: {
          text: "",
          toolCalls: [
            {
              id: "call_get_event",
              name: "get_event",
              arguments: { eventId: "event-robotics-1" },
            },
          ],
          finishReason: "TOOL_CALL",
        },
      },
      // Iteration 3: Final Answer
      {
        expectedSlot: "REASONING",
        response: {
          text: "The Autonomous Robotics Summit is published with a maximum capacity of 500 attendees.",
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
      userMessage: "Can you look up the details for the robotics summit?",
    });

    expect(result.status).toBe(AgentRunStatus.COMPLETED);
    expect(result.stepsExecuted).toBe(2);

    // Verify both plan steps persisted
    const stepsInDb = await prisma.agentPlanStep.findMany({
      where: { plan: { agentRunId: result.agentRunId } },
      orderBy: { stepNumber: "asc" },
    });

    expect(stepsInDb.length).toBe(2);
    expect(stepsInDb[0]?.actionType).toBe("search_events");
    expect(stepsInDb[0]?.status).toBe(StepStatus.COMPLETED);
    expect(stepsInDb[1]?.actionType).toBe("get_event");
    expect(stepsInDb[1]?.status).toBe(StepStatus.COMPLETED);
  });
});
