import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma, AccountStatus, MembershipStatus, CommonStatus, MemoryScope } from "@eventflow/db";
import {
  MemoryService,
  MemoryNotFoundError,
  MemoryAccessDeniedError,
  MemoryValidationError,
} from "../../src/modules/13-agent/memory.service";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";

describe("MemoryService Unit & Integration Suite (Prompt 45)", () => {
  const memoryService = new MemoryService();

  let univA: any;
  let univB: any;
  let categoryA: any;
  let eventA1: any;
  let eventA2: any;
  let eventB: any;

  let userA: any;
  let userPeerA: any;
  let userB: any;
  let userAdminA: any;

  let memberA: any;
  let memberPeerA: any;
  let memberB: any;
  let memberAdminA: any;

  let principalA: SessionPrincipal;
  let principalPeerA: SessionPrincipal;
  let principalB: SessionPrincipal;
  let principalAdminA: SessionPrincipal;

  const createdMemoryIds: string[] = [];

  beforeAll(async () => {
    // 1. Create two test universities
    univA = await prisma.university.create({
      data: {
        name: `Univ A Memory Test ${Date.now()}`,
        slug: `univ-a-mem-${Date.now()}`,
        code: `UAM-${Date.now()}`,
        status: CommonStatus.ACTIVE,
      },
    });

    univB = await prisma.university.create({
      data: {
        name: `Univ B Memory Test ${Date.now()}`,
        slug: `univ-b-mem-${Date.now()}`,
        code: `UBM-${Date.now()}`,
        status: CommonStatus.ACTIVE,
      },
    });

    // 2. Create Event Categories & Events
    categoryA = await prisma.eventCategory.create({
      data: {
        universityId: univA.id,
        name: "Workshops",
        code: `WKSHP-${Date.now()}`,
      },
    });

    const categoryB = await prisma.eventCategory.create({
      data: {
        universityId: univB.id,
        name: "Symposium",
        code: `SYMP-${Date.now()}`,
      },
    });

    eventA1 = await prisma.event.create({
      data: {
        universityId: univA.id,
        categoryId: categoryA.id,
        title: "Hackathon Alpha",
        slug: `hack-alpha-${Date.now()}`,
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 172800000),
        visibility: "PUBLIC",
        status: "APPROVED",
      },
    });

    eventA2 = await prisma.event.create({
      data: {
        universityId: univA.id,
        categoryId: categoryA.id,
        title: "Robotics Expo",
        slug: `robotics-${Date.now()}`,
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 172800000),
        visibility: "PUBLIC",
        status: "APPROVED",
      },
    });

    eventB = await prisma.event.create({
      data: {
        universityId: univB.id,
        categoryId: categoryB.id,
        title: "Univ B TechFest",
        slug: `techfest-b-${Date.now()}`,
        startTime: new Date(Date.now() + 86400000),
        endTime: new Date(Date.now() + 172800000),
        visibility: "PUBLIC",
        status: "APPROVED",
      },
    });

    // 3. Create test users
    userA = await prisma.user.create({
      data: {
        email: `student.a.${Date.now()}@univa.edu`,
        passwordHash: "hash-a",
        fullName: "Aarav Student",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userPeerA = await prisma.user.create({
      data: {
        email: `peer.a.${Date.now()}@univa.edu`,
        passwordHash: "hash-peer",
        fullName: "Priya Peer",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userB = await prisma.user.create({
      data: {
        email: `user.b.${Date.now()}@univb.edu`,
        passwordHash: "hash-b",
        fullName: "Bhavin Outsider",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    userAdminA = await prisma.user.create({
      data: {
        email: `admin.a.${Date.now()}@univa.edu`,
        passwordHash: "hash-admin",
        fullName: "Ananya Admin",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    // 4. Create Memberships
    memberA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userA.id,
        membershipNumber: `MEM-A-${Date.now()}`,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    memberPeerA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userPeerA.id,
        membershipNumber: `MEM-PEER-${Date.now()}`,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    memberB = await prisma.universityMembership.create({
      data: {
        universityId: univB.id,
        userId: userB.id,
        membershipNumber: `MEM-B-${Date.now()}`,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    memberAdminA = await prisma.universityMembership.create({
      data: {
        universityId: univA.id,
        userId: userAdminA.id,
        membershipNumber: `MEM-ADMIN-${Date.now()}`,
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 5. Create Sessions & Resolve Principals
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

    const sessAdminA = await IdentityResolver.createSession({
      userId: userAdminA.id,
      activeMembershipId: memberAdminA.id,
      ttlSeconds: 3600,
    });
    // Add ADMIN role to admin principal for tests
    const baseAdmin = await IdentityResolver.resolve(sessAdminA.rawToken);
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
  });

  // =============================================================
  // 1. USER SCOPE TESTS
  // =============================================================

  describe("USER Scope Memory", () => {
    it("creates, retrieves, updates, and deletes personal USER memory", async () => {
      // 1. Save
      const memory = await memoryService.save(principalA, {
        scope: MemoryScope.USER,
        agentType: "planner",
        memoryKey: "preferred_session_time",
        memoryValue: "Morning sessions between 9 AM and 12 PM",
        confidenceScore: 0.9,
      });

      createdMemoryIds.push(memory.id);

      expect(memory.id).toBeDefined();
      expect(memory.scope).toBe(MemoryScope.USER);
      expect(memory.universityId).toBe(univA.id);
      expect(memory.membershipId).toBe(memberA.id);
      expect(memory.entityType).toBeNull();
      expect(memory.entityId).toBeNull();
      expect(memory.memoryKey).toBe("preferred_session_time");
      expect(memory.memoryValue).toBe("Morning sessions between 9 AM and 12 PM");
      expect(memory.confidenceScore).toBe(0.9);

      // 2. Retrieve by ID
      const retrieved = await memoryService.get(principalA, memory.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(memory.id);
      expect(retrieved?.memoryValue).toBe("Morning sessions between 9 AM and 12 PM");

      // 3. List
      const list = await memoryService.list(principalA, { scope: MemoryScope.USER });
      expect(list.some((m) => m.id === memory.id)).toBe(true);

      // 4. Update
      const updated = await memoryService.update(principalA, memory.id, {
        memoryValue: "Afternoon sessions between 2 PM and 5 PM",
      });
      expect(updated.memoryValue).toBe("Afternoon sessions between 2 PM and 5 PM");

      // 5. Delete
      const deleted = await memoryService.remove(principalA, memory.id);
      expect(deleted).toBe(true);

      // 6. Verify deleted
      const checkDeleted = await memoryService.get(principalA, memory.id);
      expect(checkDeleted).toBeNull();
    });

    it("prevents peer user in the same university from reading User A's memory", async () => {
      const memory = await memoryService.save(principalA, {
        scope: MemoryScope.USER,
        agentType: "planner",
        memoryKey: "dietary_preference",
        memoryValue: "Vegetarian only",
      });
      createdMemoryIds.push(memory.id);

      // Peer user B in same university tries to get User A's memory
      const peerGet = await memoryService.get(principalPeerA, memory.id);
      expect(peerGet).toBeNull();

      // Peer user listing USER memory sees 0 of User A's memories
      const peerList = await memoryService.list(principalPeerA, { scope: MemoryScope.USER });
      expect(peerList.some((m) => m.id === memory.id)).toBe(false);

      // RLS hides another user's USER-scoped memory as not found.
      await expect(
        memoryService.update(principalPeerA, memory.id, { memoryValue: "Non-vegetarian" }),
      ).rejects.toThrow(MemoryNotFoundError);

      // The same anti-enumeration contract applies to deletion.
      await expect(memoryService.remove(principalPeerA, memory.id)).rejects.toThrow(
        MemoryNotFoundError,
      );
    });

    it("allows two users in same university to store identical memory keys without conflict", async () => {
      const key = "communication_channel";

      const memA = await memoryService.save(principalA, {
        scope: MemoryScope.USER,
        agentType: "audience",
        memoryKey: key,
        memoryValue: "Prefers Email notifications",
      });
      createdMemoryIds.push(memA.id);

      const memPeer = await memoryService.save(principalPeerA, {
        scope: MemoryScope.USER,
        agentType: "audience",
        memoryKey: key,
        memoryValue: "Prefers SMS notifications",
      });
      createdMemoryIds.push(memPeer.id);

      expect(memA.id).not.toBe(memPeer.id);
      expect(memA.membershipId).toBe(memberA.id);
      expect(memPeer.membershipId).toBe(memberPeerA.id);

      const retrievedA = await memoryService.get(principalA, memA.id);
      const retrievedPeer = await memoryService.get(principalPeerA, memPeer.id);

      expect(retrievedA?.memoryValue).toBe("Prefers Email notifications");
      expect(retrievedPeer?.memoryValue).toBe("Prefers SMS notifications");
    });

    it("filters out expired USER memories", async () => {
      // Create memory that expires in 1 second
      const expiresAt = new Date(Date.now() + 50); // 50ms in future
      const memory = await memoryService.save(principalA, {
        scope: MemoryScope.USER,
        agentType: "planner",
        memoryKey: "temp_draft_note",
        memoryValue: "Temporary note",
        expiresAt,
      });
      createdMemoryIds.push(memory.id);

      // Wait 100ms for expiration
      await new Promise((r) => setTimeout(r, 100));

      const retrieved = await memoryService.get(principalA, memory.id);
      expect(retrieved).toBeNull();

      const list = await memoryService.list(principalA, { scope: MemoryScope.USER });
      expect(list.some((m) => m.id === memory.id)).toBe(false);

      // Verify cleanupExpired cleans up expired records
      const cleanedCount = await memoryService.cleanupExpired(principalA);
      expect(cleanedCount).toBeGreaterThanOrEqual(1);
    });
  });

  // =============================================================
  // 2. EVENT SCOPE TESTS
  // =============================================================

  describe("EVENT Scope Memory", () => {
    it("creates, retrieves, and updates event-scoped memories for authorized event", async () => {
      const memory = await memoryService.save(principalAdminA, {
        scope: MemoryScope.EVENT,
        eventId: eventA1.id,
        agentType: "logistics",
        memoryKey: "expected_attendees",
        memoryValue: "Target 250 registered attendees",
        confidenceScore: 0.95,
      });
      createdMemoryIds.push(memory.id);

      expect(memory.scope).toBe(MemoryScope.EVENT);
      expect(memory.entityType).toBe("Event");
      expect(memory.entityId).toBe(eventA1.id);
      expect(memory.membershipId).toBeNull();

      // Any active member of Univ A can read event memory for a PUBLIC event
      const readByStudent = await memoryService.get(principalA, memory.id, { eventId: eventA1.id });
      expect(readByStudent).not.toBeNull();
      expect(readByStudent?.memoryValue).toBe("Target 250 registered attendees");

      // Listing by eventId
      const list = await memoryService.list(principalA, {
        scope: MemoryScope.EVENT,
        eventId: eventA1.id,
      });
      expect(list.some((m) => m.id === memory.id)).toBe(true);
    });

    it("isolates memory keys across different events without collision", async () => {
      // Both Event A1 and Event A2 use the exact same memoryKey: 'target_capacity'
      const key = "target_capacity";

      const memEvent1 = await memoryService.save(principalAdminA, {
        scope: MemoryScope.EVENT,
        eventId: eventA1.id,
        agentType: "logistics",
        memoryKey: key,
        memoryValue: "500 participants",
      });
      createdMemoryIds.push(memEvent1.id);

      const memEvent2 = await memoryService.save(principalAdminA, {
        scope: MemoryScope.EVENT,
        eventId: eventA2.id,
        agentType: "logistics",
        memoryKey: key,
        memoryValue: "150 participants",
      });
      createdMemoryIds.push(memEvent2.id);

      expect(memEvent1.id).not.toBe(memEvent2.id);
      expect(memEvent1.entityId).toBe(eventA1.id);
      expect(memEvent2.entityId).toBe(eventA2.id);

      const read1 = await memoryService.get(principalAdminA, memEvent1.id, { eventId: eventA1.id });
      const read2 = await memoryService.get(principalAdminA, memEvent2.id, { eventId: eventA2.id });

      expect(read1?.memoryValue).toBe("500 participants");
      expect(read2?.memoryValue).toBe("150 participants");
    });

    it("rejects creating EVENT memory for an event belonging to another university", async () => {
      // Principal A belongs to Univ A, trying to save memory for Univ B's event
      await expect(
        memoryService.save(principalAdminA, {
          scope: MemoryScope.EVENT,
          eventId: eventB.id,
          agentType: "planner",
          memoryKey: "unauthorized_cross_event",
          memoryValue: "Should fail",
        }),
      ).rejects.toThrow(MemoryAccessDeniedError);
    });

    it("rejects non-admin/non-organizer from modifying event memory", async () => {
      const memory = await memoryService.save(principalAdminA, {
        scope: MemoryScope.EVENT,
        eventId: eventA1.id,
        agentType: "logistics",
        memoryKey: "stage_specifications",
        memoryValue: "Requires 2 wireless mics",
      });
      createdMemoryIds.push(memory.id);

      // Student A (has no event.manage permission) tries to update
      await expect(
        memoryService.update(
          principalA,
          memory.id,
          { memoryValue: "Modified by student" },
          { eventId: eventA1.id },
        ),
      ).rejects.toThrow(MemoryAccessDeniedError);

      // Student A tries to delete
      await expect(
        memoryService.remove(principalA, memory.id, { eventId: eventA1.id }),
      ).rejects.toThrow(MemoryAccessDeniedError);
    });
  });

  // =============================================================
  // 3. TENANT SCOPE TESTS
  // =============================================================

  describe("TENANT Scope Memory", () => {
    it("allows admin to create TENANT memory and all university members to read it", async () => {
      const memory = await memoryService.save(principalAdminA, {
        scope: MemoryScope.TENANT,
        agentType: "governance",
        memoryKey: "budget_approval_policy",
        memoryValue: "All budgets above 50,000 INR require Dean approval",
        confidenceScore: 1.0,
      });
      createdMemoryIds.push(memory.id);

      expect(memory.scope).toBe(MemoryScope.TENANT);
      expect(memory.universityId).toBe(univA.id);
      expect(memory.membershipId).toBeNull();
      expect(memory.entityType).toBeNull();

      // Regular student in Univ A can read
      const readByStudent = await memoryService.get(principalA, memory.id);
      expect(readByStudent).not.toBeNull();
      expect(readByStudent?.memoryValue).toBe("All budgets above 50,000 INR require Dean approval");

      // Peer in Univ A can read
      const readByPeer = await memoryService.get(principalPeerA, memory.id);
      expect(readByPeer).not.toBeNull();
      expect(readByPeer?.id).toBe(memory.id);

      // User in Univ B CANNOT read
      const readByUnivB = await memoryService.get(principalB, memory.id);
      expect(readByUnivB).toBeNull();
    });

    it("rejects non-admin student attempting to create or modify TENANT memory", async () => {
      await expect(
        memoryService.save(principalA, {
          scope: MemoryScope.TENANT,
          agentType: "admin",
          memoryKey: "student_hallucinated_policy",
          memoryValue: "Classes cancelled on Fridays",
        }),
      ).rejects.toThrow(MemoryAccessDeniedError);
    });

    it("isolates TENANT memories between two universities sharing the same memoryKey", async () => {
      const key = "wifi_network_note";

      const memA = await memoryService.save(principalAdminA, {
        scope: MemoryScope.TENANT,
        agentType: "logistics",
        memoryKey: key,
        memoryValue: "Univ A uses IITB-Guest network",
      });
      createdMemoryIds.push(memA.id);

      // Admin principal for Univ B
      const adminB: SessionPrincipal = {
        ...principalB,
        roles: ["ADMIN"],
        permissions: ["admin.tenant.manage"],
        hasRole: () => true,
        hasPermission: () => true,
      };

      const memB = await memoryService.save(adminB, {
        scope: MemoryScope.TENANT,
        agentType: "logistics",
        memoryKey: key,
        memoryValue: "Univ B uses BITS-Campus network",
      });
      createdMemoryIds.push(memB.id);

      expect(memA.id).not.toBe(memB.id);
      expect(memA.universityId).toBe(univA.id);
      expect(memB.universityId).toBe(univB.id);

      // User in Univ A sees Univ A value
      const listA = await memoryService.list(principalA, { scope: MemoryScope.TENANT });
      const foundA = listA.find((m) => m.memoryKey === key);
      expect(foundA?.memoryValue).toBe("Univ A uses IITB-Guest network");

      // User in Univ B sees Univ B value
      const listB = await memoryService.list(principalB, { scope: MemoryScope.TENANT });
      const foundB = listB.find((m) => m.memoryKey === key);
      expect(foundB?.memoryValue).toBe("Univ B uses BITS-Campus network");
    });
  });

  // =============================================================
  // 4. MEMORYSOURCE PROVENANCE TESTS
  // =============================================================

  describe("MemorySource Provenance", () => {
    it("associates valid MemorySource and cascades on memory deletion", async () => {
      // Create a conversation message for provenance
      const conv = await prisma.conversation.create({
        data: {
          universityId: univA.id,
          title: "Planning Chat",
        },
      });

      const msg = await prisma.message.create({
        data: {
          conversationId: conv.id,
          senderType: "USER",
          content: "I always prefer morning workshops.",
        },
      });

      const memory = await memoryService.save(principalA, {
        scope: MemoryScope.USER,
        agentType: "planner",
        memoryKey: "preferred_time_provenance",
        memoryValue: "Morning workshops",
        source: {
          sourceType: "CONVERSATION_MESSAGE",
          sourceId: msg.id,
        },
      });
      createdMemoryIds.push(memory.id);

      expect(memory.sources).toHaveLength(1);
      expect(memory.sources[0]?.sourceType).toBe("CONVERSATION_MESSAGE");
      expect(memory.sources[0]?.sourceId).toBe(msg.id);

      // Delete memory and verify cascade deletes source row
      const memoryId = memory.id;
      await memoryService.remove(principalA, memoryId);

      const sources = await prisma.memorySource.findMany({
        where: { agentMemoryId: memoryId },
      });
      expect(sources).toHaveLength(0);
    });

    it("rejects cross-university conversation message as source provenance", async () => {
      // Conversation in Univ B
      const convB = await prisma.conversation.create({
        data: {
          universityId: univB.id,
          title: "Univ B Chat",
        },
      });

      const msgB = await prisma.message.create({
        data: {
          conversationId: convB.id,
          senderType: "USER",
          content: "Univ B message content",
        },
      });

      // Principal A (Univ A) tries to attach Univ B message
      await expect(
        memoryService.save(principalA, {
          scope: MemoryScope.USER,
          agentType: "planner",
          memoryKey: "cross_prov_test",
          memoryValue: "Some value",
          source: {
            sourceType: "CONVERSATION_MESSAGE",
            sourceId: msgB.id,
          },
        }),
      ).rejects.toThrow(MemoryValidationError);
    });

    it("rejects attaching private conversation message to TENANT memory to protect privacy", async () => {
      const conv = await prisma.conversation.create({
        data: {
          universityId: univA.id,
          title: "Private Planning Chat",
        },
      });

      const msg = await prisma.message.create({
        data: {
          conversationId: conv.id,
          senderType: "USER",
          content: "Private conversation message",
        },
      });

      await expect(
        memoryService.save(principalAdminA, {
          scope: MemoryScope.TENANT,
          agentType: "admin",
          memoryKey: "tenant_prov_violation",
          memoryValue: "Tenant policy",
          source: {
            sourceType: "CONVERSATION_MESSAGE",
            sourceId: msg.id,
          },
        }),
      ).rejects.toThrow(
        /Private conversation messages cannot be attached as provenance to TENANT-wide memory/i,
      );
    });
  });

  // =============================================================
  // 5. CONCURRENCY & ADVISORY LOCKING TESTS
  // =============================================================

  describe("Concurrency & Duplicate Prevention", () => {
    it("handles concurrent writes for the same logical memory key without creating duplicate rows", async () => {
      const key = "concurrent_session_pref";

      // Dispatch 5 concurrent writes simultaneously for the same user and key
      const writes = Array.from({ length: 5 }, (_, i) =>
        memoryService.save(principalA, {
          scope: MemoryScope.USER,
          agentType: "planner",
          memoryKey: key,
          memoryValue: `Concurrent update iteration ${i + 1}`,
        }),
      );

      const results = await Promise.all(writes);
      for (const res of results) {
        createdMemoryIds.push(res.id);
      }

      // Verify that all results share the EXACT SAME record ID (upserted in-place)
      const uniqueIds = Array.from(new Set(results.map((r) => r.id)));
      expect(uniqueIds).toHaveLength(1);

      // Direct database query confirms exactly 1 row exists
      const count = await prisma.agentMemory.count({
        where: {
          universityId: univA.id,
          membershipId: memberA.id,
          scope: MemoryScope.USER,
          agentType: "planner",
          memoryKey: key,
        },
      });
      expect(count).toBe(1);
    });
  });
});
