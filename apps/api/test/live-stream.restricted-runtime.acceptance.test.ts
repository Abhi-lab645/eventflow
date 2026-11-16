import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import {
  AccountStatus, MembershipStatus, PrismaClient, prisma, withTenantContext,
} from "@eventflow/db";
import { createServer } from "../src/server";
import { AuthService } from "../src/modules/01-identity/auth.service";
import { ConversationService } from "../src/modules/13-agent/conversation.service";
import { AgentRuntime } from "../src/core/agent-runtime";
import { MockLlmGateway } from "../src/core/mock-llm-gateway";
import {
  createRuntimeStreamRunner, resetAgentStreamRunner, setAgentStreamRunner,
} from "../src/modules/13-agent/stream.routes";
import {
  resetConfirmationRuntime, setConfirmationRuntime,
} from "../src/modules/13-agent/conversation.routes";

const enabled = Boolean(process.env.MIGRATION_DATABASE_URL && process.env.DATABASE_URL &&
  process.env.DATABASE_URL !== process.env.MIGRATION_DATABASE_URL &&
  process.env.EVENTFLOW_ALLOW_ADMIN_TEST_CLIENT !== "true");
const describeAcceptance = enabled ? describe : describe.skip;

function streamEvents(raw: string): Array<{ event: string; data: Record<string, any> }> {
  return raw.split("\n\n").flatMap((block) => {
    const event = block.match(/^event: (.+)$/m)?.[1];
    const data = block.match(/^data: (.+)$/m)?.[1];
    return event && data ? [{ event, data: JSON.parse(data) }] : [];
  });
}

describeAcceptance("Prompt 54 actual restricted HTTP runtime acceptance", () => {
  const app = createServer();
  const admin = new PrismaClient({ datasources: { db: { url: process.env.MIGRATION_DATABASE_URL } } });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let universityId: string;
  let foreignUniversityId: string;
  let userId: string;
  let membershipId: string;
  let targetUserId: string;
  let targetMembershipId: string;
  let conversationId: string;
  let foreignConversationId: string;
  let bearerHeader: string;
  const invitationEmail = `p54.invited.${suffix}@eventflow.test`;
  const rejectedEmail = `p54.rejected.${suffix}@eventflow.test`;
  const expiredEmail = `p54.expired.${suffix}@eventflow.test`;

  beforeAll(async () => {
    universityId = (await admin.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" }, select: { id: true },
    })).id;
    foreignUniversityId = (await admin.university.findFirstOrThrow({
      where: { slug: "nit-mysuru" }, select: { id: true },
    })).id;
    const user = await admin.user.create({
      data: {
        email: `p54.actor.${suffix}@eventflow.test`, fullName: "Prompt 54 Synthetic Actor",
        accountStatus: AccountStatus.ACTIVE,
      },
    });
    userId = user.id;
    const membership = await admin.universityMembership.create({
      data: { universityId, userId, membershipStatus: MembershipStatus.ACTIVE },
    });
    membershipId = membership.id;
    const adminRole = await admin.role.findFirstOrThrow({
      where: { universityId, code: "UNIVERSITY_ADMIN" }, select: { id: true },
    });
    await admin.membershipRole.create({
      data: { universityMembershipId: membershipId, roleId: adminRole.id, scope: "GLOBAL" },
    });
    const target = await admin.user.create({ data: {
      email: `p54.target.${suffix}@eventflow.test`, fullName: "Prompt 54 Synthetic Target",
      accountStatus: AccountStatus.ACTIVE,
    } });
    targetUserId = target.id;
    targetMembershipId = (await admin.universityMembership.create({ data: {
      universityId, userId: targetUserId, membershipStatus: MembershipStatus.ACTIVE,
    } })).id;
    await AuthService.setPassword(userId, "Prompt54Synthetic123!");
    const session = await AuthService.loginWithPassword({
      email: user.email, password: "Prompt54Synthetic123!",
    });
    bearerHeader = session.bearerHeader;
    conversationId = (await ConversationService.createConversation(session.principal, {
      title: "Prompt 54 restricted runtime",
    })).id;
    foreignConversationId = (await admin.conversation.create({
      data: { universityId: foreignUniversityId, title: "Foreign synthetic conversation" },
      select: { id: true },
    })).id;
  });

  afterAll(async () => {
    resetAgentStreamRunner();
    resetConfirmationRuntime();
    if (userId) {
      const invitations = await admin.userInvitation.findMany({
        where: { email: { in: [invitationEmail, rejectedEmail, expiredEmail] } }, select: { id: true },
      });
      const invitationIds = invitations.map((item) => item.id);
      await admin.outboxEvent.deleteMany({ where: { aggregateId: { in: invitationIds } } });
      await admin.userInvitation.deleteMany({ where: { id: { in: invitationIds } } });
      await admin.idempotencyKey.deleteMany({ where: { userId } });
      await admin.auditLog.deleteMany({ where: { userId } });
      await admin.agentRun.deleteMany({ where: { actorUserId: userId } });
      await admin.conversation.deleteMany({ where: { id: { in: [conversationId, foreignConversationId] } } });
      await admin.userSession.deleteMany({ where: { userId } });
      await admin.universityMembership.delete({ where: { id: targetMembershipId } });
      await admin.user.delete({ where: { id: targetUserId } });
      await admin.universityMembership.delete({ where: { id: membershipId } });
      await admin.user.delete({ where: { id: userId } });
    }
    await admin.$disconnect();
  });

  it("executes a real read tool under eventflow_runtime and denies foreign conversation access", async () => {
    const roles = await prisma.$queryRaw<Array<{ session_user: string; current_user: string }>>`
      SELECT session_user, current_user
    `;
    expect(roles[0]).toEqual({ session_user: "eventflow_runtime", current_user: "eventflow_auth" });
    const scoped = await withTenantContext(universityId, (tx) =>
      tx.$queryRaw<Array<{ session_user: string; current_user: string; tenant: string }>>`
        SELECT session_user, current_user, current_setting('app.university_id') AS tenant
      `, { userId, membershipId });
    expect(scoped[0]).toEqual({ session_user: "eventflow_runtime", current_user: "eventflow_app", tenant: universityId });

    const gateway = new MockLlmGateway();
    gateway.setTurns([
      { expectedSlot: "FAST", response: { text: JSON.stringify({
        specialistIds: ["admin"], intent: "Identify caller", needsClarification: false,
        suggestedTools: ["whoami"],
      }) } },
      { expectedSlot: "REASONING", response: {
        text: "", toolCalls: [{ id: "whoami-p54", name: "whoami", arguments: {} }],
        finishReason: "TOOL_CALL",
      } },
      { expectedSlot: "REASONING", response: {
        text: "Your synthetic membership is active.", toolCalls: [], finishReason: "STOP",
      } },
    ]);
    setAgentStreamRunner(createRuntimeStreamRunner(new AgentRuntime({ llmGateway: gateway })));
    const response = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", `whoami-${suffix}`)
      .send({ content: "Who am I?" });
    expect(response.status).toBe(200);
    const done = streamEvents(response.text).find((item) => item.event === "done")?.data;
    if (!done?.agentRunId) throw new Error("Missing restricted runtime completion event");
    expect(done?.status).toBe("COMPLETED");
    expect(await admin.toolExecution.count({ where: { agentRunId: done.agentRunId, toolName: "whoami" } })).toBe(1);
    expect(await admin.message.count({ where: { conversationId } })).toBe(2);
    const userMessage = await admin.message.findFirstOrThrow({ where: {
      conversationId, externalMessageId: `whoami-${suffix}`,
    } });
    expect(userMessage.messageMetadata).toMatchObject({ agentRunId: done.agentRunId });
    // Reproduce a crash before the HTTP idempotency result becomes durable.
    await admin.idempotencyKey.deleteMany({ where: {
      userId, requestPath: "/api/conversations/:id/stream",
    } });
    const replay = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).set("Idempotency-Key", `whoami-${suffix}`)
      .send({ content: "Who am I?" });
    expect(streamEvents(replay.text).find((item) => item.event === "done")?.data)
      .toMatchObject({ agentRunId: done.agentRunId, replayed: true, status: "COMPLETED" });
    expect(await admin.agentRun.count({ where: { conversationId } })).toBe(1);
    expect(await admin.message.count({ where: { conversationId } })).toBe(2);

    const denied = await request(app).post(`/api/conversations/${foreignConversationId}/stream`)
      .set("Authorization", bearerHeader).send({ content: "Foreign conversation" });
    expect(denied.status).toBe(404);
    expect(await admin.message.count({ where: { conversationId: foreignConversationId } })).toBe(0);
  });

  it("persists a T2 invitation confirmation, then executes once after human approval", async () => {
    const gateway = new MockLlmGateway();
    gateway.setTurns([
      { expectedSlot: "FAST", response: { text: JSON.stringify({
        specialistIds: ["admin"], intent: "Invite a user", needsClarification: false,
        suggestedTools: ["invite_user"],
      }) } },
      { expectedSlot: "REASONING", response: {
        text: "", toolCalls: [{ id: "invite-p54", name: "invite_user",
          arguments: { email: invitationEmail, roleCode: "STUDENT", expiresInDays: 7 } }],
        finishReason: "TOOL_CALL",
      } },
      { expectedSlot: "REASONING", response: {
        text: "The invitation was queued for delivery.", toolCalls: [], finishReason: "STOP",
      } },
    ]);
    const runtime = new AgentRuntime({ llmGateway: gateway });
    setAgentStreamRunner(createRuntimeStreamRunner(runtime));
    setConfirmationRuntime(runtime);
    const streamed = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).send({ content: `Invite ${invitationEmail} as a student` });
    expect(streamed.status).toBe(200);
    const parsed = streamEvents(streamed.text);
    const done = parsed.find((item) => item.event === "done")?.data;
    if (!done?.agentRunId) throw new Error("Missing invitation run event");
    expect(done?.status).toBe("WAITING_CONFIRMATION");
    const card = parsed.find((item) => item.event === "ui_card")?.data;
    if (!card?.cardData?.confirmationToken) throw new Error("Missing invitation confirmation card");
    expect(card?.cardData?.confirmationToken).toBeTruthy();
    expect(await admin.userInvitation.count({ where: { email: invitationEmail } })).toBe(0);

    const decision = await request(app)
      .post(`/api/confirmations/${card.cardData.confirmationToken}/decide`)
      .set("Authorization", bearerHeader).send({ decision: "CONFIRM" });
    expect(decision.status).toBe(200);
    expect(decision.body.isSuccess).toBe(true);
    expect(decision.body.recovery?.status).toBe("COMPLETED");
    expect(await admin.userInvitation.count({ where: { email: invitationEmail } })).toBe(1);
    const persistedCard = await admin.message.findFirstOrThrow({
      where: { conversationId, uiPayload: { path: ["confirmationId"], equals: decision.body.confirmation.id } },
    });
    expect((persistedCard.uiPayload as any)?.status).toBe("CONFIRMED");
    expect(await admin.toolExecution.count({ where: { agentRunId: done.agentRunId, toolName: "invite_user", isSuccess: true } })).toBe(1);

    const replay = await request(app)
      .post(`/api/confirmations/${card.cardData.confirmationToken}/decide`)
      .set("Authorization", bearerHeader).send({ decision: "CONFIRM" });
    expect(replay.status).toBe(200);
    expect(await admin.userInvitation.count({ where: { email: invitationEmail } })).toBe(1);
  });

  it("holds a T3 role assignment for approval and executes its canonical target once", async () => {
    const gateway = new MockLlmGateway();
    gateway.setTurns([
      { expectedSlot: "FAST", response: { text: JSON.stringify({
        specialistIds: ["admin"], intent: "Assign role", needsClarification: false,
        suggestedTools: ["assign_role"],
      }) } },
      { expectedSlot: "REASONING", response: {
        text: "", toolCalls: [{ id: "role-p54", name: "assign_role",
          arguments: { targetMembershipId, roleCode: "STUDENT", scope: "GLOBAL" } }],
        finishReason: "TOOL_CALL",
      } },
      { expectedSlot: "REASONING", response: {
        text: "The authorized role was assigned.", toolCalls: [], finishReason: "STOP",
      } },
    ]);
    const runtime = new AgentRuntime({ llmGateway: gateway });
    setAgentStreamRunner(createRuntimeStreamRunner(runtime));
    setConfirmationRuntime(runtime);
    const streamed = await request(app).post(`/api/conversations/${conversationId}/stream`)
      .set("Authorization", bearerHeader).send({ content: "Assign the student role to the synthetic target" });
    expect(streamed.status).toBe(200);
    const parsed = streamEvents(streamed.text);
    const done = parsed.find((item) => item.event === "done")?.data;
    if (!done?.agentRunId) throw new Error("Missing role assignment run event");
    expect(done?.status).toBe("WAITING_CONFIRMATION");
    const card = parsed.find((item) => item.event === "ui_card")?.data;
    if (!card?.cardData?.confirmationToken) throw new Error("Missing role assignment confirmation card");
    expect(card?.riskTier).toBe("T3");
    const role = await admin.role.findFirstOrThrow({ where: { universityId, code: "STUDENT" } });
    const grantWhere = { universityMembershipId: targetMembershipId, roleId: role.id };
    expect(await admin.membershipRole.count({ where: grantWhere })).toBe(0);
    const stored = await admin.agentConfirmation.findUniqueOrThrow({
      where: { confirmationToken: card.cardData.confirmationToken },
    });
    expect(stored.toolPayload).toMatchObject({ targetMembershipId, roleId: role.id, roleCode: "STUDENT" });

    const decide = () => request(app)
      .post(`/api/confirmations/${card.cardData.confirmationToken}/decide`)
      .set("Authorization", bearerHeader).send({ decision: "CONFIRM" });
    const [first, second] = await Promise.all([decide(), decide()]);
    const decision = first.status === 200 ? first : second;
    expect(decision.status).toBe(200);
    expect([200, 409, 429]).toContain(first.status);
    expect([200, 409, 429]).toContain(second.status);
    expect(decision.body.recovery?.status).toBe("COMPLETED");
    expect(await admin.membershipRole.count({ where: grantWhere })).toBe(1);
    expect(await admin.toolExecution.count({ where: { agentRunId: done.agentRunId, toolName: "assign_role", isSuccess: true } })).toBe(1);
    const replay = await request(app)
      .post(`/api/confirmations/${card.cardData.confirmationToken}/decide`)
      .set("Authorization", bearerHeader).send({ decision: "CONFIRM" });
    expect(replay.status).toBe(200);
    expect(await admin.membershipRole.count({ where: grantWhere })).toBe(1);
  });

  it("rejects and expires confirmations without creating invitations", async () => {
    const prepare = async (email: string) => {
      const gateway = new MockLlmGateway();
      gateway.setTurns([
        { expectedSlot: "FAST", response: { text: JSON.stringify({
          specialistIds: ["admin"], intent: "Invite a user", needsClarification: false,
          suggestedTools: ["invite_user"],
        }) } },
        { expectedSlot: "REASONING", response: {
          text: "", toolCalls: [{ id: `invite-${email}`, name: "invite_user",
            arguments: { email, roleCode: "STUDENT", expiresInDays: 7 } }],
          finishReason: "TOOL_CALL",
        } },
      ]);
      setAgentStreamRunner(createRuntimeStreamRunner(new AgentRuntime({ llmGateway: gateway })));
      const response = await request(app).post(`/api/conversations/${conversationId}/stream`)
        .set("Authorization", bearerHeader).send({ content: `Invite ${email}` });
      expect(response.status).toBe(200);
      const card = streamEvents(response.text).find((item) => item.event === "ui_card")?.data;
      if (!card?.cardData?.confirmationToken) throw new Error("Missing pending confirmation");
      return card.cardData.confirmationToken as string;
    };

    const rejectedToken = await prepare(rejectedEmail);
    const forged = await request(app).post("/api/confirmations/forged-p54-token/decide")
      .set("Authorization", bearerHeader).send({ decision: "CONFIRM" });
    expect(forged.status).toBe(404);
    const rejected = await request(app).post(`/api/confirmations/${rejectedToken}/decide`)
      .set("Authorization", bearerHeader).send({ decision: "REJECT" });
    expect(rejected.status).toBe(200);
    expect(rejected.body.confirmation.status).toBe("REJECTED");
    expect(await admin.userInvitation.count({ where: { email: rejectedEmail } })).toBe(0);
    const rejectedCard = await admin.message.findFirstOrThrow({
      where: { conversationId, uiPayload: { path: ["confirmationId"], equals: rejected.body.confirmation.id } },
    });
    expect((rejectedCard.uiPayload as any)?.status).toBe("REJECTED");

    const expiredToken = await prepare(expiredEmail);
    await admin.agentConfirmation.update({
      where: { confirmationToken: expiredToken }, data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    const expired = await request(app).post(`/api/confirmations/${expiredToken}/decide`)
      .set("Authorization", bearerHeader).send({ decision: "CONFIRM" });
    expect(expired.status).toBe(410);
    expect(await admin.userInvitation.count({ where: { email: expiredEmail } })).toBe(0);
  });
});
