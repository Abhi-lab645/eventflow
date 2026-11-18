import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import express from "express";
import {
  prisma,
  AccountStatus,
  MembershipStatus,
  MessageSenderType,
  StorageProvider,
} from "@eventflow/db";
import {
  MessageService,
  MessageError,
  MessageNotFoundError,
  InvalidMessageInputError,
  DEFAULT_ROLLING_WINDOW_SIZE,
} from "../../src/modules/13-agent/message.service";
import { ConversationService } from "../../src/modules/13-agent/conversation.service";
import { IdentityResolver, type SessionPrincipal } from "../../src/core/identity.resolver";
import { globalErrorHandler } from "../../src/server";

describe("MessageService Unit & Integration Tests (Prompt 24)", () => {
  let iitbUniversity: any;
  let userA: any;
  let principalIITB: SessionPrincipal;
  let testConversation: any;
  let testFile1: any;
  let testFile2: any;

  const createdConversationIds: string[] = [];
  const createdFileIds: string[] = [];

  beforeAll(async () => {
    // 1. Resolve university
    iitbUniversity = await prisma.university.findUniqueOrThrow({
      where: { slug: "iit-bengaluru" },
    });

    // 2. Create User A in IIT Bengaluru
    userA = await prisma.user.upsert({
      where: { email: "msg.user.a@iitb.ac.in" },
      update: { accountStatus: AccountStatus.ACTIVE, deletedAt: null },
      create: {
        email: "msg.user.a@iitb.ac.in",
        fullName: "Message User A",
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
        membershipNumber: "MEM-MSG-A",
        membershipStatus: MembershipStatus.ACTIVE,
      },
    });

    // 3. Resolve SessionPrincipal
    principalIITB = await IdentityResolver.resolveByUserId(userA.id, iitbUniversity.id, {
      skipCache: true,
    });

    // 4. Create a test conversation thread
    testConversation = await ConversationService.createConversation(principalIITB, {
      title: "Message Service Test Thread",
    });
    createdConversationIds.push(testConversation.id);

    // 5. Create test File records for attachment testing
    testFile1 = await prisma.file.create({
      data: {
        universityId: iitbUniversity.id,
        fileName: "event_poster.png",
        fileKey: `test/msg/poster-${Date.now()}.png`,
        mimeType: "image/png",
        fileSizeBytes: 1048576n,
        storageProvider: StorageProvider.LOCAL,
        storagePath: "/uploads/test/poster.png",
        isPublic: true,
        uploadedByUserId: userA.id,
      },
    });
    createdFileIds.push(testFile1.id);

    testFile2 = await prisma.file.create({
      data: {
        universityId: iitbUniversity.id,
        fileName: "budget_estimate.pdf",
        fileKey: `test/msg/budget-${Date.now()}.pdf`,
        mimeType: "application/pdf",
        fileSizeBytes: 2097152n,
        storageProvider: StorageProvider.LOCAL,
        storagePath: "/uploads/test/budget.pdf",
        isPublic: false,
        uploadedByUserId: userA.id,
      },
    });
    createdFileIds.push(testFile2.id);
  });

  afterAll(async () => {
    // Clean up created conversations
    if (createdConversationIds.length > 0) {
      await prisma.conversation.updateMany({
        where: { id: { in: createdConversationIds } },
        data: { activeMembershipId: null, eventId: null },
      });
      await prisma.conversationParticipant.deleteMany({
        where: { conversationId: { in: createdConversationIds } },
      });
      await prisma.messageAttachment.deleteMany({
        where: { fileId: { in: createdFileIds } },
      });
      await prisma.message.deleteMany({
        where: { conversationId: { in: createdConversationIds } },
      });
      await prisma.conversation.deleteMany({
        where: { id: { in: createdConversationIds } },
      });
    }

    // Clean up test files
    if (createdFileIds.length > 0) {
      await prisma.file.deleteMany({
        where: { id: { in: createdFileIds } },
      });
    }
  });

  // =============================================================
  // PART 1: Core Message Persistence & Specialized Factories
  // =============================================================
  describe("Part 1: Core Message Persistence & Specialized Factories", () => {
    it("persists a USER message via createUserMessage", async () => {
      const msg = await MessageService.createUserMessage(
        testConversation.id,
        "Can you help me prepare a budget proposal for the robotics club?",
        principalIITB,
      );

      expect(msg).toBeDefined();
      expect(msg.id).toBeDefined();
      expect(msg.conversationId).toBe(testConversation.id);
      expect(msg.senderType).toBe(MessageSenderType.USER);
      expect(msg.senderUserId).toBe(principalIITB.userId);
      expect(msg.senderMembershipId).toBe(principalIITB.membershipId);
      expect(msg.content).toBe("Can you help me prepare a budget proposal for the robotics club?");
      expect(msg.user).toBeDefined();
      expect(msg.user?.email).toBe("msg.user.a@iitb.ac.in");
      expect(msg.membership).toBeDefined();
    });

    it("persists an AGENT message with tokensUsed via createAgentMessage", async () => {
      const msg = await MessageService.createAgentMessage(
        testConversation.id,
        "Certainly! I have loaded the budget templates for student clubs.",
        {
          tokensUsed: 142,
          messageMetadata: { model: "gemini-1.5-pro", latencyMs: 320 },
        },
      );

      expect(msg.senderType).toBe(MessageSenderType.AGENT);
      expect(msg.content).toContain("budget templates");
      expect(msg.tokensUsed).toBe(142);
      expect(msg.messageMetadata).toEqual({
        model: "gemini-1.5-pro",
        latencyMs: 320,
      });
    });

    it("persists a SYSTEM message via createSystemMessage", async () => {
      const msg = await MessageService.createSystemMessage(
        testConversation.id,
        "Thread archived by administrator.",
        {
          messageMetadata: { severity: "info", channel: "SYSTEM_BROADCAST" },
        },
      );

      expect(msg.senderType).toBe(MessageSenderType.SYSTEM);
      expect(msg.content).toBe("Thread archived by administrator.");
      expect(msg.messageMetadata).toEqual({
        severity: "info",
        channel: "SYSTEM_BROADCAST",
      });
    });

    it("persists a TOOL message via createToolMessage with serialized output", async () => {
      const toolOutput = {
        venueId: "venue-123",
        venueName: "Main Auditorium",
        available: true,
        conflicts: [],
      };

      const msg = await MessageService.createToolMessage(
        testConversation.id,
        "checkVenueAvailability",
        toolOutput,
        {
          toolExecutionId: "exec-456",
          tokensUsed: 88,
        },
      );

      expect(msg.senderType).toBe(MessageSenderType.TOOL);
      expect(msg.tokensUsed).toBe(88);
      expect(msg.messageMetadata).toEqual({
        toolName: "checkVenueAvailability",
        toolExecutionId: "exec-456",
      });
      const parsedContent = JSON.parse(msg.content);
      expect(parsedContent.venueName).toBe("Main Auditorium");
      expect(parsedContent.available).toBe(true);
    });

    it("rejects message with empty content AND empty uiPayload", async () => {
      await expect(
        MessageService.createMessage({
          conversationId: testConversation.id,
          senderType: MessageSenderType.USER,
          content: "",
        }),
      ).rejects.toThrow(InvalidMessageInputError);
    });

    it("rejects message with invalid conversation UUID", async () => {
      await expect(
        MessageService.createMessage({
          conversationId: "not-a-valid-uuid",
          senderType: MessageSenderType.USER,
          content: "Hello",
        }),
      ).rejects.toThrow(InvalidMessageInputError);
    });

    it("rejects message for non-existent conversation", async () => {
      const nonExistentId = "00000000-0000-0000-0000-000000000000";
      await expect(
        MessageService.createMessage({
          conversationId: nonExistentId,
          senderType: MessageSenderType.USER,
          content: "Hello",
        }),
      ).rejects.toThrow(InvalidMessageInputError);
    });
  });

  // =============================================================
  // PART 2: Attachment Linking & File References
  // =============================================================
  describe("Part 2: Attachment Linking & File References", () => {
    it("persists message with attachments created inline", async () => {
      const msg = await MessageService.createMessage({
        conversationId: testConversation.id,
        senderType: MessageSenderType.USER,
        content: "Here is the poster design and the initial budget.",
        attachments: [
          testFile1.id,
          { fileId: testFile2.id, caption: "Preliminary cost estimates" },
        ],
      });

      expect(msg.attachments).toHaveLength(2);
      const posterAttachment = msg.attachments.find((a) => a.fileId === testFile1.id);
      expect(posterAttachment).toBeDefined();
      expect(posterAttachment?.file?.fileName).toBe("event_poster.png");
      expect(posterAttachment?.file?.mimeType).toBe("image/png");
      expect(posterAttachment?.file?.isPublic).toBe(true);

      const budgetAttachment = msg.attachments.find((a) => a.fileId === testFile2.id);
      expect(budgetAttachment).toBeDefined();
      expect(budgetAttachment?.caption).toBe("Preliminary cost estimates");
      expect(budgetAttachment?.file?.fileName).toBe("budget_estimate.pdf");
    });

    it("links attachments to an existing message via linkAttachments", async () => {
      const msg = await MessageService.createAgentMessage(
        testConversation.id,
        "I have generated the updated financial report for review.",
      );

      const attachments = await MessageService.linkAttachments(msg.id, [
        { fileId: testFile2.id, caption: "Attached financial report" },
      ]);

      expect(attachments).toHaveLength(1);
      expect(attachments[0]?.fileId).toBe(testFile2.id);
      expect(attachments[0]?.caption).toBe("Attached financial report");
      expect(attachments[0]?.file?.fileName).toBe("budget_estimate.pdf");

      // Verify retrieval via getMessage includes the linked attachment
      const reloaded = await MessageService.getMessage(msg.id);
      expect(reloaded.attachments).toHaveLength(1);
      expect(reloaded.attachments[0]?.fileId).toBe(testFile2.id);
    });

    it("rejects linking attachments to non-existent message", async () => {
      const dummyMsgId = "00000000-0000-0000-0000-000000000000";
      await expect(
        MessageService.linkAttachments(dummyMsgId, [{ fileId: testFile1.id }]),
      ).rejects.toThrow(MessageNotFoundError);
    });

    it("rejects invalid fileId UUID in linkAttachments", async () => {
      const msg = await MessageService.createAgentMessage(
        testConversation.id,
        "Test file validation",
      );
      await expect(
        MessageService.linkAttachments(msg.id, [{ fileId: "bad-file-uuid" }]),
      ).rejects.toThrow(InvalidMessageInputError);
    });
  });

  // =============================================================
  // PART 3: UI Payload JSON Card Builders
  // =============================================================
  describe("Part 3: UI Payload JSON Card Builders", () => {
    it("creates and persists a CONFIRMATION_CARD uiPayload", async () => {
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      const card = MessageService.createConfirmationCard({
        confirmationToken: "sec-conf-token-xyz-123",
        riskTier: "T2",
        actionName: "approveBudgetAllocation",
        summary: {
          budgetName: "Annual Tech Fest 2026",
          requestedPaise: "50000000",
          approverRole: "DEAN_STUDENT_WELFARE",
        },
        expiresAt,
      });

      const msg = await MessageService.createAgentMessage(
        testConversation.id,
        "Please confirm this budget allocation request.",
        { uiPayload: card },
      );

      expect(msg.uiPayload).toBeDefined();
      const payload = msg.uiPayload as any;
      expect(payload.type).toBe("CONFIRMATION_CARD");
      expect(payload.confirmationToken).toBe("sec-conf-token-xyz-123");
      expect(payload.riskTier).toBe("T2");
      expect(payload.actionName).toBe("approveBudgetAllocation");
      expect(payload.summary.requestedPaise).toBe("50000000");
      expect(payload.expiresAt).toBe(expiresAt.toISOString());
    });

    it("creates and persists a TICKET_QR_CARD uiPayload", async () => {
      const card = MessageService.createTicketQrCard({
        ticketId: "tick-789",
        ticketCode: "EF-IITB-88321",
        eventTitle: "National Robotics Championship",
        attendeeName: "Message User A",
        qrData: "eventflow://tickets/verify?code=EF-IITB-88321",
      });

      const msg = await MessageService.createAgentMessage(
        testConversation.id,
        "Your event ticket has been generated successfully!",
        { uiPayload: card },
      );

      expect(msg.uiPayload).toBeDefined();
      const payload = msg.uiPayload as any;
      expect(payload.type).toBe("TICKET_QR_CARD");
      expect(payload.ticketCode).toBe("EF-IITB-88321");
      expect(payload.eventTitle).toBe("National Robotics Championship");
      expect(payload.attendeeName).toBe("Message User A");
      expect(payload.qrData).toContain("code=EF-IITB-88321");
    });

    it("creates and persists a BUDGET_CARD uiPayload", async () => {
      const card = MessageService.createBudgetCard({
        budgetId: "bgt-101",
        eventTitle: "Hackathon 2026",
        allocatedPaise: "10000000",
        spentPaise: "4200000",
        remainingPaise: "5800000",
      });

      const msg = await MessageService.createAgentMessage(
        testConversation.id,
        "Here is the current budget breakdown:",
        { uiPayload: card },
      );

      expect(msg.uiPayload).toBeDefined();
      const payload = msg.uiPayload as any;
      expect(payload.type).toBe("BUDGET_CARD");
      expect(payload.budgetId).toBe("bgt-101");
      expect(payload.allocatedPaise).toBe("10000000");
      expect(payload.spentPaise).toBe("4200000");
      expect(payload.remainingPaise).toBe("5800000");
    });
  });

  // =============================================================
  // PART 4: Rolling 20-Message Window
  // =============================================================
  describe("Part 4: Rolling 20-Message Window", () => {
    it("returns all messages in chronological order when totalCount <= windowSize", async () => {
      // Create dedicated conversation
      const dedicatedConv = await ConversationService.createConversation(principalIITB, {
        title: "Rolling Window Small Test",
      });
      createdConversationIds.push(dedicatedConv.id);

      // Create 5 messages
      for (let i = 1; i <= 5; i++) {
        await MessageService.createUserMessage(
          dedicatedConv.id,
          `Sequential test message #${i}`,
          principalIITB,
        );
      }

      const window = await MessageService.getRecentWindow(dedicatedConv.id, 20);

      expect(window.totalCount).toBe(5);
      expect(window.messages).toHaveLength(5);
      expect(window.hasMore).toBe(false);
      expect(window.windowSize).toBe(20);

      // Chronological order: message #1 first, #5 last
      expect(window.messages[0]?.content).toBe("Sequential test message #1");
      expect(window.messages[4]?.content).toBe("Sequential test message #5");
    });

    it("returns the latest 20 messages in chronological order when totalCount > 20", async () => {
      // Create dedicated conversation
      const deepConv = await ConversationService.createConversation(principalIITB, {
        title: "Rolling Window 25 Messages Test",
      });
      createdConversationIds.push(deepConv.id);

      // Create 25 messages
      for (let i = 1; i <= 25; i++) {
        await MessageService.createMessage({
          conversationId: deepConv.id,
          senderType: i % 2 === 1 ? MessageSenderType.USER : MessageSenderType.AGENT,
          content: `Deep conversation message #${i}`,
          autoSummarize: false,
        });
      }

      const window = await MessageService.getRecentWindow(deepConv.id, DEFAULT_ROLLING_WINDOW_SIZE);

      expect(window.totalCount).toBe(25);
      expect(window.messages).toHaveLength(20);
      expect(window.hasMore).toBe(true);
      expect(window.windowSize).toBe(20);

      // Chronological order of the latest 20: message #6 first, #25 last
      expect(window.messages[0]?.content).toBe("Deep conversation message #6");
      expect(window.messages[19]?.content).toBe("Deep conversation message #25");
    });

    it("honors custom windowSize parameter", async () => {
      const customConv = await ConversationService.createConversation(principalIITB, {
        title: "Custom Window Size Test",
      });
      createdConversationIds.push(customConv.id);

      for (let i = 1; i <= 8; i++) {
        await MessageService.createMessage({
          conversationId: customConv.id,
          senderType: MessageSenderType.USER,
          content: `Custom window message #${i}`,
          autoSummarize: false,
        });
      }

      const window = await MessageService.getRecentWindow(customConv.id, 3);
      expect(window.totalCount).toBe(8);
      expect(window.messages).toHaveLength(3);
      expect(window.hasMore).toBe(true);
      expect(window.windowSize).toBe(3);
      expect(window.messages[0]?.content).toBe("Custom window message #6");
      expect(window.messages[2]?.content).toBe("Custom window message #8");
    });
  });

  // =============================================================
  // PART 5: Rolling Summary Maintenance
  // =============================================================
  describe("Part 5: Rolling Summary Maintenance", () => {
    it("updates rolling summary directly via updateRollingSummary", async () => {
      const summaryConv = await ConversationService.createConversation(principalIITB, {
        title: "Rolling Summary Direct Update",
      });
      createdConversationIds.push(summaryConv.id);

      const updated = await MessageService.updateRollingSummary(
        summaryConv.id,
        "Prior discussion focused on venue selection and speaker confirmations.",
      );

      expect(updated.rollingSummary).toBe(
        "Prior discussion focused on venue selection and speaker confirmations.",
      );

      const window = await MessageService.getRecentWindow(summaryConv.id);
      expect(window.rollingSummary).toBe(
        "Prior discussion focused on venue selection and speaker confirmations.",
      );
    });

    it("maintainRollingSummary does nothing when total messages <= windowSize", async () => {
      const smallConv = await ConversationService.createConversation(principalIITB, {
        title: "Small Conv Summary Test",
      });
      createdConversationIds.push(smallConv.id);

      for (let i = 1; i <= 5; i++) {
        await MessageService.createMessage({
          conversationId: smallConv.id,
          senderType: MessageSenderType.USER,
          content: `Short thread message ${i}`,
          autoSummarize: false,
        });
      }

      const result = await MessageService.maintainRollingSummary(smallConv.id, {
        windowSize: 10,
      });

      expect(result).toBeNull();
    });

    it("maintainRollingSummary synthesizes summary when message count exceeds windowSize", async () => {
      const largeConv = await ConversationService.createConversation(principalIITB, {
        title: "Large Conv Summary Test",
      });
      createdConversationIds.push(largeConv.id);

      // Create 15 messages with a windowSize of 10
      for (let i = 1; i <= 15; i++) {
        await MessageService.createMessage({
          conversationId: largeConv.id,
          senderType: i % 2 === 1 ? MessageSenderType.USER : MessageSenderType.AGENT,
          content: `Step #${i}: discussed event milestone planning details.`,
          autoSummarize: false,
        });
      }

      const summary = await MessageService.maintainRollingSummary(largeConv.id, {
        windowSize: 10,
      });

      expect(summary).toBeDefined();
      expect(summary).toContain("Summary of prior discussion (5 messages):");
      expect(summary).toContain("Step #1");
      expect(summary).toContain("Step #5");

      // Verify conversation record in database has rollingSummary set
      const reloadedConv = await prisma.conversation.findUniqueOrThrow({
        where: { id: largeConv.id },
      });
      expect(reloadedConv.rollingSummary).toBe(summary);
    });

    it("maintainRollingSummary supports customSummarizer callback", async () => {
      const customConv = await ConversationService.createConversation(principalIITB, {
        title: "Custom Summarizer Test",
      });
      createdConversationIds.push(customConv.id);

      for (let i = 1; i <= 6; i++) {
        await MessageService.createMessage({
          conversationId: customConv.id,
          senderType: MessageSenderType.USER,
          content: `Data point ${i}`,
          autoSummarize: false,
        });
      }

      const customSummary = await MessageService.maintainRollingSummary(customConv.id, {
        windowSize: 4,
        customSummarizer: async (older) =>
          `[AI Compact] Summarized ${older.length} earlier questions into unified context.`,
      });

      expect(customSummary).toBe(
        "[AI Compact] Summarized 2 earlier questions into unified context.",
      );
    });
  });

  // =============================================================
  // PART 6: Message Retrieval, Pagination & Deletion
  // =============================================================
  describe("Part 6: Message Retrieval, Pagination & Deletion", () => {
    it("lists messages with pagination and ordering", async () => {
      const listConv = await ConversationService.createConversation(principalIITB, {
        title: "Listing Pagination Test",
      });
      createdConversationIds.push(listConv.id);

      for (let i = 1; i <= 10; i++) {
        await MessageService.createMessage({
          conversationId: listConv.id,
          senderType: MessageSenderType.USER,
          content: `Pagination item ${i}`,
          autoSummarize: false,
        });
      }

      // First page (ascending)
      const page1 = await MessageService.listMessages(listConv.id, {
        limit: 4,
        offset: 0,
        order: "asc",
      });
      expect(page1.total).toBe(10);
      expect(page1.items).toHaveLength(4);
      expect(page1.items[0]?.content).toBe("Pagination item 1");
      expect(page1.items[3]?.content).toBe("Pagination item 4");

      // Second page (ascending)
      const page2 = await MessageService.listMessages(listConv.id, {
        limit: 4,
        offset: 4,
        order: "asc",
      });
      expect(page2.items).toHaveLength(4);
      expect(page2.items[0]?.content).toBe("Pagination item 5");

      // Descending order
      const descList = await MessageService.listMessages(listConv.id, {
        limit: 3,
        order: "desc",
      });
      expect(descList.items[0]?.content).toBe("Pagination item 10");
    });

    it("retrieves single message details via getMessage", async () => {
      const msg = await MessageService.createUserMessage(
        testConversation.id,
        "Fetch single message test",
        principalIITB,
      );

      const fetched = await MessageService.getMessage(msg.id);
      expect(fetched.id).toBe(msg.id);
      expect(fetched.content).toBe("Fetch single message test");
      expect(fetched.user?.fullName).toBe("Message User A");
    });

    it("deletes a message by id", async () => {
      const msg = await MessageService.createUserMessage(
        testConversation.id,
        "Message to be deleted",
        principalIITB,
      );

      await MessageService.deleteMessage(msg.id);

      await expect(MessageService.getMessage(msg.id)).rejects.toThrow(MessageNotFoundError);
    });
  });

  // =============================================================
  // PART 7: Express Global Error Handler Integration
  // =============================================================
  describe("Part 7: Express Global Error Handler Integration", () => {
    it("formats MessageNotFoundError as HTTP 404 MESSAGE_NOT_FOUND", async () => {
      const testApp = express();
      const dummyId = "44444444-4444-4444-4444-444444444444";

      testApp.get("/test-msg-not-found", () => {
        throw new MessageNotFoundError(dummyId);
      });
      testApp.use(globalErrorHandler);

      const res = await request(testApp).get("/test-msg-not-found");
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("MESSAGE_NOT_FOUND");
      expect(res.body.error.messageId).toBe(dummyId);
    });

    it("formats InvalidMessageInputError as HTTP 400 INVALID_MESSAGE_INPUT", async () => {
      const testApp = express();

      testApp.get("/test-invalid-msg", () => {
        throw new InvalidMessageInputError("Content cannot be blank");
      });
      testApp.use(globalErrorHandler);

      const res = await request(testApp).get("/test-invalid-msg");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_MESSAGE_INPUT");
      expect(res.body.error.message).toBe("Content cannot be blank");
    });

    it("formats general MessageError as HTTP 400 MESSAGE_ERROR", async () => {
      const testApp = express();

      testApp.get("/test-msg-error", () => {
        throw new MessageError("Generic message domain failure");
      });
      testApp.use(globalErrorHandler);

      const res = await request(testApp).get("/test-msg-error");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("MESSAGE_ERROR");
      expect(res.body.error.message).toBe("Generic message domain failure");
    });
  });
});
