import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { AccountStatus, MembershipStatus, prisma } from "@eventflow/db";
import { createServer } from "../../src/server";
import { AuthService } from "../../src/modules/01-identity/auth.service";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import { AgentRuntime } from "../../src/core/agent-runtime";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { LlmGatewayError } from "../../src/core/llm/errors";
import {
  createRuntimeStreamRunner,
  resetAgentStreamRunner,
  setAgentStreamRunner,
} from "../../src/modules/13-agent/stream.routes";

function events(raw: string): Array<{ event: string; data: Record<string, any> }> {
  return raw.split("\n\n").flatMap((block) => {
    const event = block.match(/^event: (.+)$/m)?.[1];
    const data = block.match(/^data: (.+)$/m)?.[1];
    return event && data ? [{ event, data: JSON.parse(data) }] : [];
  });
}

describe("Prompt 54 real HTTP to AgentRuntime bridge", () => {
  const app = createServer();
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let universityId: string;
  let userId: string;
  let membershipId: string;
  let conversationId: string;
  let bearerHeader: string;

  beforeAll(async () => {
    universityId = (await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" }, select: { id: true },
    })).id;
    const user = await prisma.user.create({
      data: {
        email: `live.stream.${suffix}@eventflow.test`,
        fullName: "Live Stream Test User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    userId = user.id;
    const membership = await prisma.universityMembership.create({
      data: { universityId, userId, membershipStatus: MembershipStatus.ACTIVE },
    });
    membershipId = membership.id;
    await AuthService.setPassword(userId, "LiveStreamTest123!");
    const session = await AuthService.loginWithPassword({
      email: user.email, password: "LiveStreamTest123!",
    });
    bearerHeader = session.bearerHeader;
    conversationId = (await ConversationService.createConversation(session.principal, {
      title: "Prompt 54 real runtime test",
    })).id;
  });

  afterEach(() => resetAgentStreamRunner());

  afterAll(async () => {
    resetAgentStreamRunner();
    if (conversationId) {
      await prisma.agentRun.deleteMany({ where: { conversationId } });
      await prisma.conversation.delete({ where: { id: conversationId } });
    }
    if (userId) {
      await prisma.idempotencyKey.deleteMany({ where: { userId } });
      await prisma.userSession.deleteMany({ where: { userId } });
      await prisma.universityMembership.delete({ where: { id: membershipId } });
      await prisma.user.delete({ where: { id: userId } });
    }
  });

  it("runs a genuine authorized read tool, persists messages and plan, and replays without mutation", async () => {
    const gateway = new MockLlmGateway();
    gateway.setTurns([
      { expectedSlot: "FAST", response: { text: JSON.stringify({
        specialistIds: ["admin"], intent: "Identify caller", needsClarification: false,
        suggestedTools: ["whoami"],
      }) } },
      { expectedSlot: "REASONING", response: {
        text: "", toolCalls: [{ id: "call-whoami", name: "whoami", arguments: {} }],
        finishReason: "TOOL_CALL",
      } },
      { expectedSlot: "REASONING", response: {
        text: "You are the verified university member.", toolCalls: [], finishReason: "STOP",
      } },
    ]);
    setAgentStreamRunner(createRuntimeStreamRunner(new AgentRuntime({ llmGateway: gateway })));
    const key = `live-${suffix}`;
    const first = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", key)
      .send({ content: "Who am I?" });
    expect(first.status).toBe(200);
    const streamed = events(first.text);
    expect(streamed.map((item) => item.event)).toEqual(expect.arrayContaining([
      "thought", "plan_update", "tool_call", "text_delta", "done",
    ]));
    const done = streamed.find((item) => item.event === "done")?.data;
    if (!done?.agentRunId || !done?.userMessageId) throw new Error("Missing real runtime completion event");
    expect(done?.status).toBe("COMPLETED");
    expect(done?.userMessageId).toBeTruthy();
    expect(streamed.find((item) => item.event === "tool_call" && item.data.status === "EXECUTED")?.data)
      .not.toHaveProperty("output");
    expect(await prisma.agentRun.findUnique({ where: { id: done.agentRunId } })).toMatchObject({
      status: "COMPLETED", actorUserId: userId, actorMembershipId: membershipId,
    });
    expect(await prisma.agentPlan.count({ where: { agentRunId: done.agentRunId } })).toBe(1);
    expect(await prisma.toolExecution.count({ where: { agentRunId: done.agentRunId, toolName: "whoami" } })).toBe(1);
    expect(await prisma.message.count({ where: { conversationId } })).toBe(2);

    const replay = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", key)
      .send({ content: "Who am I?" });
    expect(replay.status).toBe(200);
    expect(events(replay.text).find((item) => item.event === "done")?.data).toMatchObject({
      replayed: true, agentRunId: done.agentRunId, userMessageId: done.userMessageId,
    });
    expect(await prisma.message.count({ where: { conversationId } })).toBe(2);
    expect(await prisma.agentRun.count({ where: { conversationId } })).toBe(1);
  });

  it("rejects unauthenticated requests before SSE is opened", async () => {
    const response = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .send({ content: "Who am I?" });
    expect(response.status).toBe(401);
    expect(response.headers["content-type"]).not.toContain("text/event-stream");
  });

  it("rejects cookie-authenticated mutations without an approved Origin", async () => {
    const response = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Cookie", `session_token=${bearerHeader.slice(7)}`)
      .send({ content: "Cross-site request" });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("ORIGIN_DENIED");
  });

  it("keeps provider failures structured and does not expose exception text", async () => {
    const gateway = new MockLlmGateway();
    gateway.setTurns([
      { expectedSlot: "FAST", response: { text: JSON.stringify({
        specialistIds: ["admin"], intent: "Answer question", needsClarification: false,
      }) } },
      { expectedSlot: "REASONING", error: new LlmGatewayError("private-provider-diagnostic", {
        code: "PROVIDER_UNAVAILABLE", provider: "gemini", modelSlot: "REASONING", isRetryable: false,
      }) },
    ]);
    setAgentStreamRunner(createRuntimeStreamRunner(new AgentRuntime({ llmGateway: gateway })));
    const key = `failure-${suffix}`;
    const response = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", key)
      .send({ content: "Provider failure test" });
    expect(response.status).toBe(200);
    expect(response.text).not.toContain("private-provider-diagnostic");
    expect(events(response.text).find((item) => item.event === "done")?.data.status).toBe("FAILED");
    expect(await prisma.message.count({
      where: {
        conversationId,
        senderType: "AGENT",
        content: "Gemini is temporarily unavailable. Please try again shortly.",
        messageMetadata: { path: ["phase"], equals: "provider_error" },
      },
    })).toBe(1);
    const messagesBeforeReplay = await prisma.message.count({ where: { conversationId } });
    const replay = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", key)
      .send({ content: "Provider failure test" });
    expect(replay.status).toBe(200);
    expect(events(replay.text).find((item) => item.event === "done")?.data).toMatchObject({
      status: "FAILED", replayed: true,
    });
    expect(await prisma.message.count({ where: { conversationId } })).toBe(messagesBeforeReplay);
  });

  it("reports a provider quota failure clearly without retrying into another model call", async () => {
    const gateway = new MockLlmGateway();
    gateway.setTurns([
      { expectedSlot: "FAST", error: new LlmGatewayError("Gemini quota exceeded for project", {
        code: "QUOTA_EXCEEDED", provider: "gemini", modelSlot: "FAST", isRetryable: false, statusCode: 429,
      }) },
    ]);
    setAgentStreamRunner(createRuntimeStreamRunner(new AgentRuntime({ llmGateway: gateway })));
    const key = `quota-${suffix}`;
    const response = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", key)
      .send({ content: "Synthetic quota handling test" });
    const parsed = events(response.text);
    expect(parsed.find((item) => item.event === "error")?.data).toMatchObject({
      code: "QUOTA_EXCEEDED",
      message: "Gemini quota is exhausted. Check the provider quota or billing, then retry.",
    });
    expect(parsed.find((item) => item.event === "done")?.data.status).toBe("FAILED");
    expect(gateway.getRemainingTurns()).toHaveLength(0);
  });
});
