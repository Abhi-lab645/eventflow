import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma, AccountStatus, MembershipStatus, CommonStatus, MemoryScope } from "@eventflow/db";
import { toolRegistry } from "../../src/core/tool-registry";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { MemoryService, MemoryAccessDeniedError } from "../../src/modules/13-agent/memory.service";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { toolDefinitionToLlmDeclaration } from "../../src/core/llm/tool-schema";
import {
  rememberFactTool,
  forgetFactTool,
  type RememberFactOutput,
  type ForgetFactOutput,
} from "../../src/specialists/tools/mod13-memory.tools";

describe("Conversational Memory Tools — Security & Multi-Tenant Isolation (Prompt 46)", () => {
  const memoryService = new MemoryService();

  let univA: any;
  let univB: any;
  let eventA: any;
  let categoryA: any;

  let userA: any;
  let userPeerA: any;
  let userB: any;
  let userSuspended: any;
  let userAdminA: any;

  let memberA: any;
  let memberPeerA: any;
  let memberB: any;
  let memberSuspended: any;
  let memberAdminA: any;

  let principalA: SessionPrincipal;
  let principalPeerA: SessionPrincipal;
  let principalB: SessionPrincipal;
  let principalSuspended: SessionPrincipal;
  let principalAdminA: SessionPrincipal;

  const createdMemoryIds: string[] = [];

  beforeAll(async () => {
    // 1. Universities
    univA = await prisma.university.create({
      data: {
        name: `Univ A Sec Mem ${Date.now()}`,
        slug: `univ-a-sec-mem-${Date.now()}`,
        code: `UASM-${Date.now()}`,
        status: CommonStatus.ACTIVE,
      },
    });

    univB = await prisma.university.create({
      data: {
        name: `Univ B Sec Mem ${Date.now()}`,
        slug: `univ-b-sec-mem-${Date.now()}`,
        code: `UBSM-${Date.now()}`,
        status: CommonStatus.ACTIVE,
      },
    });

    categoryA = await prisma.eventCategory.create({
      data: {
        universityId: univA.id,
        name: `Sec Mem Cat ${Date.now()}`,
        code: `CAT-${Date.now()}`,
      },
    });

    eventA = await prisma.event.create({
      data: {
        universityId: univA.id,
        categoryId: categoryA.id,
        title: "Sec Memory Target Event",
        slug: `sec-mem-event-${Date.now()}`,
        status: "DRAFT",
        visibility: "PUBLIC",
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 172800000),
      },
    });

    // 2. Users
    userA = await prisma.user.create({
      data: {
        email: `student.sec.a.${Date.now()}@univa.edu`,
        passwordHash: "hash-sec-a",
        fullName: "Aarav Owner",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userPeerA = await prisma.user.create({
      data: {
        email: `peer.sec.a.${Date.now()}@univa.edu`,
        passwordHash: "hash-sec-peer",
        fullName: "Priya Peer",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userB = await prisma.user.create({
      data: {
        email: `user.sec.b.${Date.now()}@univb.edu`,
        passwordHash: "hash-sec-b",
        fullName: "Bhavin CrossTenant",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userSuspended = await prisma.user.create({
      data: {
        email: `suspended.${Date.now()}@univa.edu`,
        passwordHash: "hash-sec-susp",
        fullName: "Suspended User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userAdminA = await prisma.user.create({
      data: {
        email: `admin.sec.a.${Date.now()}@univa.edu`,
        passwordHash: "hash-sec-admin",
        fullName: "Ananya Admin",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    // 3. Memberships
    memberA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userA.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    memberPeerA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userPeerA.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    memberB = await prisma.universityMembership.create({
      data: {
        universityId: univB.id,
        userId: userB.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    memberSuspended = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userSuspended.id,
        membershipStatus: MembershipStatus.SUSPENDED,
      },
    });

    memberAdminA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userAdminA.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 4. Resolve Principals
    const sessA = await IdentityResolver.createSession({
      userId: userA.id,
      activeMembershipId: memberA.id,
      ttlSeconds: 3600,
    });
    principalA = await IdentityResolver.resolve(sessA.rawToken);

    const sessPeerA = await IdentityResolver.createSession({
      userId: userPeerA.id,
      activeMembershipId: memberPeerA.id,
      ttlSeconds: 3600,
    });
    principalPeerA = await IdentityResolver.resolve(sessPeerA.rawToken);

    const sessB = await IdentityResolver.createSession({
      userId: userB.id,
      activeMembershipId: memberB.id,
      ttlSeconds: 3600,
    });
    principalB = await IdentityResolver.resolve(sessB.rawToken);

    principalSuspended = {
      ...principalA,
      membershipStatus: MembershipStatus.SUSPENDED,
    };

    const sessAdmin = await IdentityResolver.createSession({
      userId: userAdminA.id,
      activeMembershipId: memberAdminA.id,
      ttlSeconds: 3600,
    });
    const baseAdmin = await IdentityResolver.resolve(sessAdmin.rawToken);
    principalAdminA = {
      ...baseAdmin,
      roles: ["ADMIN"],
      permissions: ["admin.tenant.manage", "event.manage", "event.read"],
      hasRole: (r: string) => r === "ADMIN" || baseAdmin.hasRole(r),
      hasPermission: (p: string) =>
        ["admin.tenant.manage", "event.manage", "event.read"].includes(p) ||
        baseAdmin.hasPermission(p),
    };
  });

  afterAll(async () => {
    if (createdMemoryIds.length > 0) {
      await prisma.memorySource.deleteMany({
        where: { agentMemoryId: { in: createdMemoryIds } },
      });
      await prisma.agentMemory.deleteMany({
        where: { id: { in: createdMemoryIds } },
      });
    }
    if (eventA?.id) {
      await prisma.event.delete({ where: { id: eventA.id } });
    }
    if (categoryA?.id) {
      await prisma.eventCategory.delete({ where: { id: categoryA.id } });
    }
  });

  // =============================================================
  // 1. CROSS-USER ISOLATION WITHIN SAME UNIVERSITY
  // =============================================================

  describe("Cross-User Isolation within same University", () => {
    it("prevents User B from deleting User A's personal memory by memoryId", async () => {
      // User A creates personal memory
      const savedA = await rememberFactTool.execute(principalA, {
        memoryKey: "private_exam_schedule",
        memoryValue: "Exams start on Dec 15",
      });
      createdMemoryIds.push(savedA.memoryId);

      // User Peer A attempts to delete User A's memory
      const attempt = await forgetFactTool.execute(principalPeerA, {
        memoryId: savedA.memoryId,
      });

      expect(attempt.success).toBe(false);
      expect(attempt.operation).toBe("not_found");

      // Verify User A's memory is still intact
      const checkA = await prisma.agentMemory.findUnique({
        where: { id: savedA.memoryId },
      });
      expect(checkA).not.toBeNull();
      expect(checkA?.memoryValue).toBe("Exams start on Dec 15");
    });

    it("prevents User B from deleting User A's memory by memoryKey", async () => {
      // User A creates personal memory
      const savedA = await rememberFactTool.execute(principalA, {
        memoryKey: "secret_volunteer_role",
        memoryValue: "Stage Manager Lead",
      });
      createdMemoryIds.push(savedA.memoryId);

      // User Peer A attempts to forget by that same key
      const attempt = await forgetFactTool.execute(principalPeerA, {
        memoryKey: "secret_volunteer_role",
      });

      expect(attempt.success).toBe(false);
      expect(attempt.operation).toBe("not_found");

      // Verify User A's record remains
      const checkA = await prisma.agentMemory.findUnique({
        where: { id: savedA.memoryId },
      });
      expect(checkA).not.toBeNull();
    });

    it("allows User Peer A to save the same key without mutating User A's memory", async () => {
      // User A has saved 'secret_volunteer_role'
      // User Peer A saves 'secret_volunteer_role' with a completely different value
      const savedPeer = await rememberFactTool.execute(principalPeerA, {
        memoryKey: "secret_volunteer_role",
        memoryValue: "Audience Usher",
      });
      createdMemoryIds.push(savedPeer.memoryId);

      expect(savedPeer.operation).toBe("created");
      expect(savedPeer.memoryId).not.toBe(createdMemoryIds[createdMemoryIds.length - 2]);

      // Verify User A's memory is still "Stage Manager Lead"
      const checkA = await memoryService.list(principalA, {
        scope: MemoryScope.USER,
        memoryKey: "secret_volunteer_role",
      });
      expect(checkA).toHaveLength(1);
      expect(checkA[0]?.memoryValue).toBe("Stage Manager Lead");

      // Verify User Peer A's memory is "Audience Usher"
      const checkPeer = await memoryService.list(principalPeerA, {
        scope: MemoryScope.USER,
        memoryKey: "secret_volunteer_role",
      });
      expect(checkPeer).toHaveLength(1);
      expect(checkPeer[0]?.memoryValue).toBe("Audience Usher");
    });
  });

  // =============================================================
  // 2. CROSS-TENANT ISOLATION
  // =============================================================

  describe("Cross-Tenant Isolation", () => {
    it("prevents User in Univ B from deleting User in Univ A's memory", async () => {
      const savedA = await rememberFactTool.execute(principalA, {
        memoryKey: "univ_a_personal_badge",
        memoryValue: "Badge #1004",
      });
      createdMemoryIds.push(savedA.memoryId);

      // User B in Univ B attempts deletion
      const attempt = await forgetFactTool.execute(principalB, {
        memoryId: savedA.memoryId,
      });

      expect(attempt.success).toBe(false);
      expect(attempt.operation).toBe("not_found");

      const checkA = await prisma.agentMemory.findUnique({
        where: { id: savedA.memoryId },
      });
      expect(checkA).not.toBeNull();
    });
  });

  // =============================================================
  // 3. SCOPE ESCALATION PREVENTION (SECTIONS 9 & 10)
  // =============================================================

  describe("Scope Escalation Prevention (Crucial Security Guardrail)", () => {
    it("hides EVENT-scoped memory existence from forget_fact", async () => {
      // Admin saves an EVENT-scoped memory directly via MemoryService
      const eventMemory = await memoryService.save(principalAdminA, {
        scope: MemoryScope.EVENT,
        eventId: eventA.id,
        agentType: "planner",
        memoryKey: "official_event_theme",
        memoryValue: "Innovations in Quantum Computing",
      });
      createdMemoryIds.push(eventMemory.id);

      // User A tries to delete it via conversational forget_fact tool
      const attempt = await forgetFactTool.execute(principalA, {
        memoryId: eventMemory.id,
      });

      expect(attempt.success).toBe(false);
      expect(attempt.operation).toBe("not_found");
      expect(attempt.message).toContain("No accessible personal memory");

      // Verify EVENT memory was NOT deleted
      const checkEvent = await prisma.agentMemory.findUnique({
        where: { id: eventMemory.id },
      });
      expect(checkEvent).not.toBeNull();
    });

    it("rejects forget_fact with scope_denied when targeting a TENANT-scoped memory", async () => {
      // Admin saves a TENANT-scoped memory directly via MemoryService
      const tenantMemory = await memoryService.save(principalAdminA, {
        scope: MemoryScope.TENANT,
        agentType: "admin",
        memoryKey: "campus_wide_catering_contract",
        memoryValue: "Sole vendor: Campus Dining Services Inc.",
      });
      createdMemoryIds.push(tenantMemory.id);

      // User A tries to delete it via conversational forget_fact tool
      const attempt = await forgetFactTool.execute(principalA, {
        memoryId: tenantMemory.id,
      });

      expect(attempt.success).toBe(false);
      expect(attempt.operation).toBe("scope_denied");
      expect(attempt.message).toContain("can only delete personal USER-scoped memories");

      // Verify TENANT memory was NOT deleted
      const checkTenant = await prisma.agentMemory.findUnique({
        where: { id: tenantMemory.id },
      });
      expect(checkTenant).not.toBeNull();
    });

    it("ensures remember_fact strictly saves to USER scope regardless of caller input", async () => {
      // Attempting to pass extra scope field in JS runtime
      const saved = await rememberFactTool.execute(principalA, {
        memoryKey: "hack_attempt_scope",
        memoryValue: "Should be forced to USER",
        // @ts-expect-error deliberately attempting scope injection
        scope: "TENANT",
      });
      createdMemoryIds.push(saved.memoryId);

      expect(saved.scope).toBe("USER");

      const checkInDb = await prisma.agentMemory.findUnique({
        where: { id: saved.memoryId },
      });
      expect(checkInDb?.scope).toBe(MemoryScope.USER);
      expect(checkInDb?.membershipId).toBe(memberA.id);
    });
  });

  // =============================================================
  // 4. INACTIVE MEMBERSHIP PROTECTION
  // =============================================================

  describe("Inactive Membership Enforcement", () => {
    it("rejects remember_fact when caller has a suspended membership", async () => {
      await expect(
        rememberFactTool.execute(principalSuspended, {
          memoryKey: "suspended_user_pref",
          memoryValue: "Should fail",
        }),
      ).rejects.toThrow(MemoryAccessDeniedError);
    });

    it("rejects forget_fact when caller has a suspended membership", async () => {
      await expect(
        forgetFactTool.execute(principalSuspended, {
          memoryKey: "suspended_user_pref",
        }),
      ).rejects.toThrow(MemoryAccessDeniedError);
    });
  });

  // =============================================================
  // 5. MOCK LLM GATEWAY PROPOSAL & TOOL EXECUTION INTEGRATION
  // =============================================================

  describe("MockLlmGateway Proposal Simulation", () => {
    it("simulates LLM proposing remember_fact tool call and executes it via toolRegistry", async () => {
      const mockGateway = new MockLlmGateway();

      // Script an LLM response proposing remember_fact
      mockGateway.setTurns([
        {
          response: {
            text: "I will remember that you prefer morning workshops for future scheduling.",
            toolCalls: [
              {
                id: "call_remember_1",
                name: "remember_fact",
                arguments: {
                  memoryKey: "workshop_preference",
                  memoryValue: "Prefers morning workshops between 9 AM and 12 PM",
                },
              },
            ],
          },
        },
      ]);

      // Request from LLM with declared tool
      const response = await mockGateway.generate({
        slot: "REASONING",
        messages: [
          {
            role: "user",
            content: "Please remember that I prefer morning workshops between 9 AM and 12 PM.",
          },
        ],
        tools: [toolDefinitionToLlmDeclaration(rememberFactTool)],
      });

      expect(response.toolCalls).toHaveLength(1);
      const proposedCall = response.toolCalls[0]!;
      expect(proposedCall.name).toBe("remember_fact");

      // Execute proposed tool through ToolRegistry
      const output = await toolRegistry.executeDirect<any, RememberFactOutput>(
        proposedCall.name,
        principalA,
        proposedCall.arguments,
      );

      expect(output.success).toBe(true);
      expect(output.operation).toBe("created");
      expect(output.memoryKey).toBe("workshop_preference");
      createdMemoryIds.push(output.memoryId);

      // Verify in DB
      const inDb = await prisma.agentMemory.findUnique({
        where: { id: output.memoryId },
      });
      expect(inDb).not.toBeNull();
      expect(inDb?.memoryValue).toBe("Prefers morning workshops between 9 AM and 12 PM");
    });

    it("simulates LLM proposing forget_fact tool call and executes it via toolRegistry", async () => {
      const mockGateway = new MockLlmGateway();

      // Script an LLM response proposing forget_fact
      mockGateway.setTurns([
        {
          response: {
            text: "I will remove your workshop preference.",
            toolCalls: [
              {
                id: "call_forget_1",
                name: "forget_fact",
                arguments: {
                  memoryKey: "workshop_preference",
                },
              },
            ],
          },
        },
      ]);

      const response = await mockGateway.generate({
        slot: "REASONING",
        messages: [
          {
            role: "user",
            content: "Forget my workshop preference.",
          },
        ],
        tools: [toolDefinitionToLlmDeclaration(forgetFactTool)],
      });

      expect(response.toolCalls).toHaveLength(1);
      const proposedCall = response.toolCalls[0]!;
      expect(proposedCall.name).toBe("forget_fact");

      // Execute proposed tool through ToolRegistry
      const output = await toolRegistry.executeDirect<any, ForgetFactOutput>(
        proposedCall.name,
        principalA,
        proposedCall.arguments,
      );

      expect(output.success).toBe(true);
      expect(output.operation).toBe("deleted");

      // Verify in DB that it is gone
      const inDb = await prisma.agentMemory.findFirst({
        where: {
          universityId: univA.id,
          membershipId: memberA.id,
          memoryKey: "workshop_preference",
        },
      });
      expect(inDb).toBeNull();
    });
  });
});
