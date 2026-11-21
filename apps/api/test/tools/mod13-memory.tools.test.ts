import { describe, it, expect, beforeAll, afterAll } from "vitest";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  RiskTier,
  MemoryScope,
} from "@eventflow/db";
import { toolRegistry } from "../../src/core/tool-registry";
import { specialistRegistry } from "../../src/specialists/specialist.registry";
import { resolveSpecialistTools } from "../../src/specialists/specialist.tool-resolver";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { memoryService } from "../../src/modules/13-agent/memory.service";
import {
  rememberFactTool,
  forgetFactTool,
  RememberFactInputSchema,
  ForgetFactInputSchema,
  type RememberFactOutput,
  type ForgetFactOutput,
} from "../../src/specialists/tools/mod13-memory.tools";

describe("Conversational Memory Tools — Unit & Integration Suite (Prompt 46)", () => {
  let univA: any;
  let userA: any;
  let memberA: any;
  let principalA: SessionPrincipal;

  const createdMemoryIds: string[] = [];

  beforeAll(async () => {
    // 1. Create test university
    univA = await prisma.university.create({
      data: {
        name: `Univ A Memory Tools Test ${Date.now()}`,
        slug: `univ-a-tools-${Date.now()}`,
        code: `UAT-${Date.now()}`,
        status: CommonStatus.ACTIVE,
      },
    });

    // 2. Create test user
    userA = await prisma.user.create({
      data: {
        email: `student.tools.${Date.now()}@univa.edu`,
        passwordHash: "hash-tools-a",
        fullName: "Aarav ToolTester",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    // 3. Create active membership
    memberA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userA.id,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 4. Resolve authenticated SessionPrincipal
    const sessA = await IdentityResolver.createSession({
      userId: userA.id,
      activeMembershipId: memberA.id,
      ttlSeconds: 3600,
    });
    principalA = await IdentityResolver.resolve(sessA.rawToken);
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
  });

  // =============================================================
  // 1. TOOL DEFINITIONS & REGISTRY METADATA
  // =============================================================

  describe("Tool Definitions & Registry Compliance", () => {
    it("registers remember_fact and forget_fact in ToolRegistry singleton", () => {
      expect(toolRegistry.has("remember_fact")).toBe(true);
      expect(toolRegistry.has("forget_fact")).toBe(true);
    });

    it("verifies remember_fact metadata: T1 risk tier, self-scope, admin specialist", () => {
      const def = toolRegistry.get("remember_fact")!;
      expect(def).toBeDefined();
      expect(def.name).toBe("remember_fact");
      expect(def.specialist).toBe("admin");
      expect(def.riskTier).toBe(RiskTier.T1);
      expect(def.permissionCode).toBe("user.memory.manage");
      expect(def.isSelfService).toBe(true);
      expect(def.isHumanOnly).toBe(false);

      if (def.scopeResolver) {
        const scope = def.scopeResolver({ memoryKey: "k", memoryValue: "v" }, principalA)!;
        expect(scope).not.toBeNull();
        expect(scope.targetUniversityId).toBe(principalA.universityId);
        expect(scope.targetEntityUserId).toBe(principalA.userId);
        expect(scope.targetEntityMembershipId).toBe(principalA.membershipId);
      }
    });

    it("verifies forget_fact metadata: T1 risk tier, self-scope, admin specialist", () => {
      const def = toolRegistry.get("forget_fact")!;
      expect(def).toBeDefined();
      expect(def.name).toBe("forget_fact");
      expect(def.specialist).toBe("admin");
      expect(def.riskTier).toBe(RiskTier.T1);
      expect(def.permissionCode).toBe("user.memory.manage");
      expect(def.isSelfService).toBe(true);
      expect(def.isHumanOnly).toBe(false);

      if (def.scopeResolver) {
        const scope = def.scopeResolver({ memoryKey: "k" }, principalA)!;
        expect(scope).not.toBeNull();
        expect(scope.targetUniversityId).toBe(principalA.universityId);
        expect(scope.targetEntityUserId).toBe(principalA.userId);
        expect(scope.targetEntityMembershipId).toBe(principalA.membershipId);
      }
    });

    it("includes memory tools and personal_memory capability in admin specialist config", () => {
      const adminConfig = specialistRegistry.get("admin");
      expect(adminConfig.toolNames).toContain("remember_fact");
      expect(adminConfig.toolNames).toContain("forget_fact");
      expect(adminConfig.capabilityTags).toContain("personal_memory");
    });

    it("resolves memory tools into admin effective tools via resolveSpecialistTools", () => {
      const adminConfig = specialistRegistry.get("admin");
      const resolved = resolveSpecialistTools(adminConfig, toolRegistry);

      expect(resolved.effectiveTools.map((t) => t.name)).toContain("remember_fact");
      expect(resolved.effectiveTools.map((t) => t.name)).toContain("forget_fact");

      const rememberDecl = resolved.providerDeclarations.find((d) => d.name === "remember_fact");
      expect(rememberDecl).toBeDefined();
      expect(rememberDecl?.riskTier).toBe(RiskTier.T1);
      expect(rememberDecl?.parameters.properties).toHaveProperty("memoryKey");
      expect(rememberDecl?.parameters.properties).toHaveProperty("memoryValue");

      const forgetDecl = resolved.providerDeclarations.find((d) => d.name === "forget_fact");
      expect(forgetDecl).toBeDefined();
      expect(forgetDecl?.riskTier).toBe(RiskTier.T1);
      expect(forgetDecl?.parameters.properties).toHaveProperty("memoryKey");
      expect(forgetDecl?.parameters.properties).toHaveProperty("memoryId");
    });
  });

  // =============================================================
  // 2. REMEMBER_FACT TOOL EXECUTION
  // =============================================================

  describe("remember_fact execution", () => {
    it("creates a new USER memory record with created operation status", async () => {
      const result: RememberFactOutput = await rememberFactTool.execute(principalA, {
        memoryKey: "preferred_workshop_time",
        memoryValue: "Morning sessions between 9 AM and 11 AM",
      });

      expect(result.success).toBe(true);
      expect(result.operation).toBe("created");
      expect(result.scope).toBe("USER");
      expect(result.memoryKey).toBe("preferred_workshop_time");
      expect(result.memoryId).toBeDefined();
      expect(result.message).toContain("saved");

      createdMemoryIds.push(result.memoryId);

      // Verify in DB directly
      const savedInDb = await prisma.agentMemory.findUnique({
        where: { id: result.memoryId },
      });
      expect(savedInDb).not.toBeNull();
      expect(savedInDb?.scope).toBe(MemoryScope.USER);
      expect(savedInDb?.membershipId).toBe(memberA.id);
      expect(savedInDb?.universityId).toBe(univA.id);
      expect(savedInDb?.memoryValue).toBe("Morning sessions between 9 AM and 11 AM");
    });

    it("updates existing memory record when saving same key, returning updated status", async () => {
      // First save
      const res1 = await rememberFactTool.execute(principalA, {
        memoryKey: "dietary_preference",
        memoryValue: "Vegetarian",
      });
      expect(res1.operation).toBe("created");
      createdMemoryIds.push(res1.memoryId);

      // Second save with same key
      const res2 = await rememberFactTool.execute(principalA, {
        memoryKey: "dietary_preference",
        memoryValue: "Vegan / Lactose intolerant",
      });

      expect(res2.success).toBe(true);
      expect(res2.operation).toBe("updated");
      expect(res2.memoryId).toBe(res1.memoryId);
      expect(res2.message).toContain("updated");

      // Verify DB record updated in place
      const updatedInDb = await prisma.agentMemory.findUnique({
        where: { id: res1.memoryId },
      });
      expect(updatedInDb?.memoryValue).toBe("Vegan / Lactose intolerant");
    });

    it("stores expiresAt when a future expiration timestamp is provided", async () => {
      const futureDate = new Date(Date.now() + 86400000 * 7); // 7 days ahead
      const result = await rememberFactTool.execute(principalA, {
        memoryKey: "temp_parking_permit",
        memoryValue: "Permit Slot B-12",
        expiresAt: futureDate.toISOString(),
      });

      expect(result.success).toBe(true);
      createdMemoryIds.push(result.memoryId);

      const inDb = await prisma.agentMemory.findUnique({
        where: { id: result.memoryId },
      });
      expect(inDb?.expiresAt).not.toBeNull();
      expect(inDb?.expiresAt?.toISOString()).toBe(futureDate.toISOString());
    });

    it("records conversation message source provenance when sourceMessageId is provided", async () => {
      // Create conversation and message fixture for provenance
      const conv = await prisma.conversation.create({
        data: {
          universityId: univA.id,
          activeMembershipId: memberA.id,
          title: "Memory Provenance Test",
        },
      });
      const msg = await prisma.message.create({
        data: {
          conversationId: conv.id,
          senderType: "USER",
          senderUserId: userA.id,
          senderMembershipId: memberA.id,
          content: "Remember that I like front row seating",
        },
      });

      const result = await rememberFactTool.execute(principalA, {
        memoryKey: "seating_preference",
        memoryValue: "Front row seating",
        sourceMessageId: msg.id,
      });

      expect(result.success).toBe(true);
      createdMemoryIds.push(result.memoryId);

      const sources = await prisma.memorySource.findMany({
        where: { agentMemoryId: result.memoryId },
      });
      expect(sources).toHaveLength(1);
      expect(sources[0]?.sourceType).toBe("CONVERSATION_MESSAGE");
      expect(sources[0]?.sourceId).toBe(msg.id);

      // Clean up message & conv
      await prisma.message.delete({ where: { id: msg.id } });
      await prisma.conversation.delete({ where: { id: conv.id } });
    });

    it("executes remember_fact successfully through toolRegistry.executeDirect via PolicyEngine", async () => {
      const output = await toolRegistry.executeDirect<any, RememberFactOutput>(
        "remember_fact",
        principalA,
        {
          memoryKey: "notification_channel",
          memoryValue: "Send alerts via SMS and Email",
        },
      );

      expect(output.success).toBe(true);
      expect(output.scope).toBe("USER");
      expect(output.memoryKey).toBe("notification_channel");
      createdMemoryIds.push(output.memoryId);
    });

    it("rejects invalid input via RememberFactInputSchema validation", () => {
      // Empty key
      expect(() =>
        RememberFactInputSchema.parse({
          memoryKey: "",
          memoryValue: "Some value",
        }),
      ).toThrow();

      // Empty value
      expect(() =>
        RememberFactInputSchema.parse({
          memoryKey: "valid_key",
          memoryValue: "",
        }),
      ).toThrow();

      // Invalid ISO date
      expect(() =>
        RememberFactInputSchema.parse({
          memoryKey: "valid_key",
          memoryValue: "valid_value",
          expiresAt: "not-a-date",
        }),
      ).toThrow();

      // Invalid UUID for sourceMessageId
      expect(() =>
        RememberFactInputSchema.parse({
          memoryKey: "valid_key",
          memoryValue: "valid_value",
          sourceMessageId: "not-a-uuid",
        }),
      ).toThrow();
    });
  });

  // =============================================================
  // 3. FORGET_FACT TOOL EXECUTION
  // =============================================================

  describe("forget_fact execution", () => {
    it("deletes personal memory by exact memoryId", async () => {
      // Pre-save memory
      const saved = await rememberFactTool.execute(principalA, {
        memoryKey: "temporary_note",
        memoryValue: "Will be deleted by ID",
      });
      createdMemoryIds.push(saved.memoryId);

      // Execute forget by ID
      const result: ForgetFactOutput = await forgetFactTool.execute(principalA, {
        memoryId: saved.memoryId,
      });

      expect(result.success).toBe(true);
      expect(result.operation).toBe("deleted");
      expect(result.scope).toBe("USER");
      expect(result.memoryId).toBe(saved.memoryId);
      expect(result.message).toContain("removed");

      // Verify deletion in DB
      const inDb = await prisma.agentMemory.findUnique({
        where: { id: saved.memoryId },
      });
      expect(inDb).toBeNull();
    });

    it("deletes personal memory by unambiguous memoryKey", async () => {
      // Pre-save memory
      const saved = await rememberFactTool.execute(principalA, {
        memoryKey: "key_to_forget_unambiguously",
        memoryValue: "Delete me by key",
      });
      createdMemoryIds.push(saved.memoryId);

      // Execute forget by key
      const result: ForgetFactOutput = await forgetFactTool.execute(principalA, {
        memoryKey: "key_to_forget_unambiguously",
      });

      expect(result.success).toBe(true);
      expect(result.operation).toBe("deleted");
      expect(result.scope).toBe("USER");
      expect(result.memoryId).toBe(saved.memoryId);

      // Verify deletion in DB
      const inDb = await prisma.agentMemory.findUnique({
        where: { id: saved.memoryId },
      });
      expect(inDb).toBeNull();
    });

    it("returns not_found gracefully without throwing when memoryId does not exist", async () => {
      const nonExistentId = "a0000000-0000-4000-8000-000000000099";
      const result = await forgetFactTool.execute(principalA, {
        memoryId: nonExistentId,
      });

      expect(result.success).toBe(false);
      expect(result.operation).toBe("not_found");
      expect(result.scope).toBe("USER");
      expect(result.message).toContain("No accessible personal memory found");
    });

    it("returns not_found gracefully when memoryKey does not match any personal memory", async () => {
      const result = await forgetFactTool.execute(principalA, {
        memoryKey: "completely_unknown_key_xyz",
      });

      expect(result.success).toBe(false);
      expect(result.operation).toBe("not_found");
      expect(result.scope).toBe("USER");
      expect(result.message).toContain("No saved personal memory found");
    });

    it("returns ambiguous safely when multiple memories match the same key", async () => {
      // Manually create two memories for the same user with same key under different agentTypes
      const mem1 = await prisma.agentMemory.create({
        data: {
          universityId: univA.id,
          membershipId: memberA.id,
          scope: MemoryScope.USER,
          agentType: "planner",
          memoryKey: "ambiguous_test_key",
          memoryValue: "Planner value",
        },
      });
      const mem2 = await prisma.agentMemory.create({
        data: {
          universityId: univA.id,
          membershipId: memberA.id,
          scope: MemoryScope.USER,
          agentType: "logistics",
          memoryKey: "ambiguous_test_key",
          memoryValue: "Logistics value",
        },
      });
      createdMemoryIds.push(mem1.id, mem2.id);

      // Attempt to forget by key without specifying ID
      const result = await forgetFactTool.execute(principalA, {
        memoryKey: "ambiguous_test_key",
      });

      expect(result.success).toBe(false);
      expect(result.operation).toBe("ambiguous");
      expect(result.scope).toBe("USER");
      expect(result.message).toContain("Multiple memories matched");

      // Verify neither was deleted
      const check1 = await prisma.agentMemory.findUnique({ where: { id: mem1.id } });
      const check2 = await prisma.agentMemory.findUnique({ where: { id: mem2.id } });
      expect(check1).not.toBeNull();
      expect(check2).not.toBeNull();
    });

    it("executes forget_fact successfully through toolRegistry.executeDirect via PolicyEngine", async () => {
      const saved = await rememberFactTool.execute(principalA, {
        memoryKey: "reg_exec_key",
        memoryValue: "Value to forget via registry",
      });
      createdMemoryIds.push(saved.memoryId);

      const output = await toolRegistry.executeDirect<any, ForgetFactOutput>(
        "forget_fact",
        principalA,
        {
          memoryId: saved.memoryId,
        },
      );

      expect(output.success).toBe(true);
      expect(output.operation).toBe("deleted");
      expect(output.memoryId).toBe(saved.memoryId);
    });

    it("rejects invalid input via ForgetFactInputSchema when neither id nor key is provided", () => {
      expect(() =>
        ForgetFactInputSchema.parse({}),
      ).toThrow(/Either memoryId or memoryKey must be provided/);
    });
  });
});
