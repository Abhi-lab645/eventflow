import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import express from "express";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  CommonStatus,
  ChannelType,
  PrismaClient,
} from "@eventflow/db";
import {
  ConversationService,
  ConversationNotFoundError,
  ConversationAccessDeniedError,
  ConversationLockedError,
  InvalidConversationOperationError,
  hashUuidToBigInt,
} from "../../src/modules/13-agent/conversation.service";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { createServer, globalErrorHandler } from "../../src/server";

describe("ConversationService Unit & Integration Tests (Prompt 23)", () => {
  const app = createServer();

  let principalIITB: SessionPrincipal;
  let principalOtherUser: SessionPrincipal;
  let principalNITM: SessionPrincipal;

  let userA: any;
  let userB: any;
  let userNITM: any;

  let iitbUniversity: any;
  let nitmUniversity: any;
  let iitbEvent: any;

  beforeAll(async () => {
    // 1. Resolve universities
    iitbUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    nitmUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "nit-mysuru" },
    });

    // 2. Create User A in IIT Bengaluru
    userA = await prisma.user.upsert({
      where: { email: "conv.user.a@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "conv.user.a@iitb.ac.in",
        fullName: "Conversation User A",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    const membershipA = await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: iitbUniversity.id,
          userId: userA.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: iitbUniversity.id,
        userId: userA.id,
        membershipNumber: "MEM-CONV-A",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 3. Create User B in IIT Bengaluru (different user to test access control)
    userB = await prisma.user.upsert({
      where: { email: "conv.user.b@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "conv.user.b@iitb.ac.in",
        fullName: "Conversation User B",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: iitbUniversity.id,
          userId: userB.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: iitbUniversity.id,
        userId: userB.id,
        membershipNumber: "MEM-CONV-B",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 4. Create User NITM (different university to test tenant isolation)
    userNITM = await prisma.user.upsert({
      where: { email: "conv.user.nitm@nitm.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "conv.user.nitm@nitm.ac.in",
        fullName: "NITM Tenant User",
        accountStatus: AccountStatus.ACTIVE,
      },
    });

    await prisma.universityMembership.upsert({
      where: {
        universityId_userId: {
          universityId: nitmUniversity.id,
          userId: userNITM.id,
        },
      },
      update: { membershipStatus: MembershipStatus.ACTIVE, leftAt: null },
      create: {
        universityId: nitmUniversity.id,
        userId: userNITM.id,
        membershipNumber: "MEM-CONV-NITM",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 5. Create a test event in IIT Bengaluru
    const category = await prisma.eventCategory.findFirstOrThrow({
      where: { universityId: iitbUniversity.id },
    });

    iitbEvent = await prisma.event.create({
      data: {
        universityId: iitbUniversity.id,
        categoryId: category.id,
        title: "IITB Hackathon 2026",
        slug: `iitb-hackathon-${Date.now()}`,
        startTime: new Date(Date.now() + 86400000 * 7),
        endTime: new Date(Date.now() + 86400000 * 8),
      },
    });

    // 6. Resolve SessionPrincipals
    principalIITB = await IdentityResolver.resolveByUserId(userA.id, iitbUniversity.id, {
      skipCache: true,
    });
    principalOtherUser = await IdentityResolver.resolveByUserId(userB.id, iitbUniversity.id, {
      skipCache: true,
    });
    principalNITM = await IdentityResolver.resolveByUserId(userNITM.id, nitmUniversity.id, {
      skipCache: true,
    });
  });

  afterAll(async () => {
    // Clean up created conversations for userA and test event
    if (userA) {
      const userConvs = await prisma.conversation.findMany({
        where: { participants: { some: { userId: userA.id } } },
        select: { id: true },
      });
      const convIds = userConvs.map((c) => c.id);
      if (convIds.length > 0) {
        await prisma.conversation.updateMany({
          where: { id: { in: convIds } },
          data: { activeMembershipId: null, eventId: null },
        });
        await prisma.conversationParticipant.deleteMany({
          where: { conversationId: { in: convIds } },
        });
        await prisma.message.deleteMany({
          where: { conversationId: { in: convIds } },
        });
        await prisma.conversation.deleteMany({
          where: { id: { in: convIds } },
        });
      }
    }
    if (iitbEvent) {
      await prisma.event.deleteMany({
        where: { id: iitbEvent.id },
      });
    }
  });

  // =============================================================
  // PART 1: Create Conversation Thread
  // =============================================================
  describe("Part 1: Create Conversation Thread", () => {
    it("creates a new conversation with caller as OWNER participant", async () => {
      const conv = await ConversationService.createConversation(principalIITB, {
        title: "Hackathon Planning",
        channelType: ChannelType.WEB,
      });

      expect(conv.id).toBeDefined();
      expect(conv.title).toBe("Hackathon Planning");
      expect(conv.channelType).toBe(ChannelType.WEB);
      expect(conv.universityId).toBe(principalIITB.universityId);
      expect(conv.activeMembershipId).toBe(principalIITB.membershipId);
      expect(conv.status).toBe(CommonStatus.ACTIVE);
      expect(conv.isPinned).toBe(false);

      // Verify participant in DB
      expect(conv.participants.length).toBe(1);
      expect(conv.participants[0]?.userId).toBe(principalIITB.userId);
      expect(conv.participants[0]?.role).toBe("OWNER");
    });

    it("creates conversation with an initial user message", async () => {
      const conv = await ConversationService.createConversation(principalIITB, {
        title: "Proposal Review Discussion",
        initialMessage: "Can we draft the event proposal for next week?",
      });

      const loaded = await ConversationService.loadConversation(principalIITB, conv.id, {
        includeMessages: true,
      });

      expect(loaded.messages).toBeDefined();
      expect(loaded.messages?.length).toBe(1);
      expect(loaded.messages?.[0]?.content).toBe("Can we draft the event proposal for next week?");
      expect(loaded.messages?.[0]?.senderUserId).toBe(principalIITB.userId);
    });

    it("creates conversation linked to an active event", async () => {
      const conv = await ConversationService.createConversation(principalIITB, {
        title: "Event Operations Thread",
        eventId: iitbEvent.id,
      });

      expect(conv.eventId).toBe(iitbEvent.id);
      expect(conv.event?.id).toBe(iitbEvent.id);
      expect(conv.event?.title).toBe(iitbEvent.title);
    });

    it("rejects event from a different university or non-existent event", async () => {
      await expect(
        ConversationService.createConversation(principalNITM, {
          title: "Cross-Tenant Thread",
          eventId: iitbEvent.id, // Event belongs to IITB, not NITM
        }),
      ).rejects.toThrow(InvalidConversationOperationError);
    });
  });

  // =============================================================
  // PART 2: List Conversations
  // =============================================================
  describe("Part 2: List Conversations", () => {
    let pinnedConv: any;
    let normalConv: any;

    beforeAll(async () => {
      // Create a pinned conversation with unique title
      pinnedConv = await ConversationService.createConversation(principalIITB, {
        title: `Unique Pinned Target ${Date.now()}`,
      });
      await ConversationService.pinConversation(principalIITB, pinnedConv.id, true);

      // Create a standard conversation
      normalConv = await ConversationService.createConversation(principalIITB, {
        title: "Standard Thread",
      });
    });

    it("lists conversations with pinned items ordered first", async () => {
      const result = await ConversationService.listConversations(principalIITB);

      expect(result.items.length).toBeGreaterThanOrEqual(2);
      expect(result.total).toBeGreaterThanOrEqual(2);

      // First item must be pinned
      expect(result.items[0]?.isPinned).toBe(true);
    });

    it("filters conversations by isPinned: true", async () => {
      const result = await ConversationService.listConversations(principalIITB, {
        isPinned: true,
      });

      expect(result.items.length).toBeGreaterThanOrEqual(1);
      expect(result.items.every((c) => c.isPinned)).toBe(true);
    });

    it("filters conversations by search term in title", async () => {
      const result = await ConversationService.listConversations(principalIITB, {
        search: pinnedConv.title,
      });

      expect(result.items.length).toBe(1);
      expect(result.items[0]?.title).toBe(pinnedConv.title);
    });

    it("enforces multi-tenant isolation: NITM user sees 0 IITB conversations", async () => {
      const result = await ConversationService.listConversations(principalNITM);
      expect(result.total).toBe(0);
      expect(result.items.length).toBe(0);
    });
  });

  // =============================================================
  // PART 3: Load Conversation & Access Control
  // =============================================================
  describe("Part 3: Load Conversation & Access Control", () => {
    let conv: any;

    beforeAll(async () => {
      conv = await ConversationService.createConversation(principalIITB, {
        title: "Private Planning",
      });
    });

    it("loads conversation details and participants successfully", async () => {
      const loaded = await ConversationService.loadConversation(principalIITB, conv.id);
      expect(loaded.id).toBe(conv.id);
      expect(loaded.title).toBe("Private Planning");
      expect(loaded.participants.length).toBe(1);
      expect(loaded.participants[0]?.user?.email).toBe(principalIITB.email);
    });

    it("throws ConversationAccessDeniedError when non-participant tries to access thread", async () => {
      await expect(
        ConversationService.loadConversation(principalOtherUser, conv.id),
      ).rejects.toThrow(ConversationAccessDeniedError);
    });

    it("throws ConversationNotFoundError for non-existent conversation ID", async () => {
      const nonExistentId = "00000000-0000-0000-0000-000000000000";
      await expect(
        ConversationService.loadConversation(principalIITB, nonExistentId),
      ).rejects.toThrow(ConversationNotFoundError);
    });

    it("throws ConversationNotFoundError when accessed by user of another university (Multi-Tenant)", async () => {
      await expect(ConversationService.loadConversation(principalNITM, conv.id)).rejects.toThrow(
        ConversationNotFoundError,
      );
    });
  });

  // =============================================================
  // PART 4: Pin, Rename, Set Membership & Event
  // =============================================================
  describe("Part 4: Pin, Rename, Set Membership & Event", () => {
    let conv: any;

    beforeAll(async () => {
      conv = await ConversationService.createConversation(principalIITB, {
        title: "Initial Thread Title",
      });
    });

    it("pinConversation toggles isPinned to true and false", async () => {
      const pinned = await ConversationService.pinConversation(principalIITB, conv.id, true);
      expect(pinned.isPinned).toBe(true);

      const unpinned = await ConversationService.pinConversation(principalIITB, conv.id, false);
      expect(unpinned.isPinned).toBe(false);
    });

    it("renameConversation updates thread title", async () => {
      const renamed = await ConversationService.renameConversation(
        principalIITB,
        conv.id,
        "Updated Project Discussion",
      );
      expect(renamed.title).toBe("Updated Project Discussion");

      const loaded = await ConversationService.loadConversation(principalIITB, conv.id);
      expect(loaded.title).toBe("Updated Project Discussion");
    });

    it("rejects empty or excessively long titles", async () => {
      await expect(
        ConversationService.renameConversation(principalIITB, conv.id, ""),
      ).rejects.toThrow(InvalidConversationOperationError);

      await expect(
        ConversationService.renameConversation(principalIITB, conv.id, "a".repeat(256)),
      ).rejects.toThrow(InvalidConversationOperationError);
    });

    it("setActiveMembership updates active membership on conversation", async () => {
      const updated = await ConversationService.setActiveMembership(
        principalIITB,
        conv.id,
        principalIITB.membershipId,
      );
      expect(updated.activeMembershipId).toBe(principalIITB.membershipId);
    });

    it("setEventId links and unlinks an event on conversation", async () => {
      // Link event
      const linked = await ConversationService.setEventId(principalIITB, conv.id, iitbEvent.id);
      expect(linked.eventId).toBe(iitbEvent.id);

      // Unlink event
      const unlinked = await ConversationService.setEventId(principalIITB, conv.id, null);
      expect(unlinked.eventId).toBeNull();
    });
  });

  // =============================================================
  // PART 5: Message Appending & LastMessageAt Updating
  // =============================================================
  describe("Part 5: Append Messages to Thread", () => {
    it("appendMessage persists user/agent message and updates lastMessageAt", async () => {
      const conv = await ConversationService.createConversation(principalIITB, {
        title: "Streaming Conversation",
      });

      const initialTimestamp = conv.lastMessageAt.getTime();

      // Wait 10ms to ensure timestamp difference
      await new Promise((r) => setTimeout(r, 10));

      const message = await ConversationService.appendMessage(conv.id, {
        content: "What is the status of the auditorium?",
        senderUserId: principalIITB.userId,
        senderMembershipId: principalIITB.membershipId,
      });

      expect(message.id).toBeDefined();
      expect(message.content).toBe("What is the status of the auditorium?");

      const updated = await ConversationService.loadConversation(principalIITB, conv.id, {
        includeMessages: true,
      });
      expect(updated.lastMessageAt.getTime()).toBeGreaterThanOrEqual(initialTimestamp);
      expect(updated.messages?.length).toBe(1);
    });
  });

  // =============================================================
  // PART 6: PostgreSQL Advisory Lock (pg_try_advisory_xact_lock)
  // =============================================================
  describe("Part 6: PostgreSQL Advisory Lock (pg_try_advisory_xact_lock)", () => {
    it("hashUuidToBigInt produces deterministic 64-bit signed BigInt", () => {
      const uuid = "1771ea03-f6af-4242-8b79-97ed10661ed0";
      const key1 = hashUuidToBigInt(uuid);
      const key2 = hashUuidToBigInt(uuid);

      expect(typeof key1).toBe("bigint");
      expect(key1).toBe(key2);
    });

    it("tryAcquireLock acquires advisory lock successfully in a transaction", async () => {
      const conv = await ConversationService.createConversation(principalIITB);

      const acquired = await prisma.$transaction(async (tx) => {
        return await ConversationService.tryAcquireLock(tx, conv.id);
      });

      expect(acquired).toBe(true);
    });

    it("serializes concurrent transactions: second transaction cannot acquire lock while first is held", async () => {
      const conv = await ConversationService.createConversation(principalIITB);

      const client1 = new PrismaClient();
      const client2 = new PrismaClient();

      let tx2Acquired: boolean | undefined;
      let resolveBarrier: () => void;
      const barrier = new Promise<void>((r) => {
        resolveBarrier = r;
      });

      // Transaction 1 acquires lock and holds it until barrier is released
      const p1 = client1.$transaction(async (tx1) => {
        const locked = await ConversationService.tryAcquireLock(tx1, conv.id);
        await barrier;
        return locked;
      });

      // Delay slightly so tx1 gets the lock first
      await new Promise((r) => setTimeout(r, 80));

      // Transaction 2 tries to acquire lock on the same conversationId
      const p2 = client2.$transaction(async (tx2) => {
        tx2Acquired = await ConversationService.tryAcquireLock(tx2, conv.id);
        resolveBarrier();
      });

      const [tx1Acquired] = await Promise.all([p1, p2]);

      expect(tx1Acquired).toBe(true);
      expect(tx2Acquired).toBe(false);

      await client1.$disconnect();
      await client2.$disconnect();
    });

    it("acquireLockOrThrow throws ConversationLockedError when lock is busy", async () => {
      const conv = await ConversationService.createConversation(principalIITB);

      const client1 = new PrismaClient();
      const client2 = new PrismaClient();

      let resolveBarrier: () => void;
      const barrier = new Promise<void>((r) => {
        resolveBarrier = r;
      });

      const p1 = client1.$transaction(async (tx1) => {
        await ConversationService.acquireLockOrThrow(tx1, conv.id);
        await barrier;
      });

      await new Promise((r) => setTimeout(r, 80));

      let caughtError: any;
      const p2 = client2.$transaction(async (tx2) => {
        try {
          await ConversationService.acquireLockOrThrow(tx2, conv.id);
        } catch (err) {
          caughtError = err;
        } finally {
          resolveBarrier();
        }
      });

      await Promise.all([p1, p2]);

      expect(caughtError).toBeInstanceOf(ConversationLockedError);
      expect(caughtError.conversationId).toBe(conv.id);

      await client1.$disconnect();
      await client2.$disconnect();
    });

    it("withConversationLock executes callback and automatically releases lock", async () => {
      const conv = await ConversationService.createConversation(principalIITB);

      const result = await ConversationService.withConversationLock(conv.id, async (_tx) => {
        return "step_completed";
      });

      expect(result).toBe("step_completed");

      // Verify lock was released: subsequent lock acquisition succeeds
      const nextRun = await ConversationService.withConversationLock(conv.id, async (_tx) => {
        return "next_run_completed";
      });
      expect(nextRun).toBe("next_run_completed");
    });
  });

  // =============================================================
  // PART 7: Express Global Error Handler Integration
  // =============================================================
  describe("Part 7: Express Global Error Handler Integration", () => {
    it("formats ConversationLockedError as HTTP 429 CONVERSATION_LOCKED", async () => {
      const testApp = express();
      const dummyId = "11111111-1111-1111-1111-111111111111";

      testApp.get("/test-locked", () => {
        throw new ConversationLockedError("Turn busy", dummyId);
      });
      testApp.use(globalErrorHandler);

      const res = await request(testApp).get("/test-locked");
      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe("CONVERSATION_LOCKED");
      expect(res.body.error.conversationId).toBe(dummyId);
    });

    it("formats ConversationNotFoundError as HTTP 404 CONVERSATION_NOT_FOUND", async () => {
      const testApp = express();
      const dummyId = "22222222-2222-2222-2222-222222222222";

      testApp.get("/test-not-found", () => {
        throw new ConversationNotFoundError(dummyId);
      });
      testApp.use(globalErrorHandler);

      const res = await request(testApp).get("/test-not-found");
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONVERSATION_NOT_FOUND");
    });

    it("formats ConversationAccessDeniedError as HTTP 403 CONVERSATION_ACCESS_DENIED", async () => {
      const testApp = express();
      const dummyConvId = "33333333-3333-3333-3333-333333333333";
      const dummyUserId = "44444444-4444-4444-4444-444444444444";

      testApp.get("/test-forbidden", () => {
        throw new ConversationAccessDeniedError(dummyConvId, dummyUserId);
      });
      testApp.use(globalErrorHandler);

      const res = await request(testApp).get("/test-forbidden");
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("CONVERSATION_ACCESS_DENIED");
    });
  });
});
