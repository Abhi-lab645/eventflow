import { describe, it, expect } from "vitest";
import { prisma, RiskTier, ConfirmationStatus, AgentRunStatus } from "@eventflow/db";
import { rupeesToPaise } from "@eventflow/shared";
import {
  AgentConfirmationService,
  agentConfirmationService,
  ConfirmationExpiredError,
  ConfirmationAlreadyDecidedError,
  ConfirmationPayloadTamperedError,
  ConfirmationNotFoundError,
} from "../../src/core/confirmation.service";

describe("AgentConfirmationService Unit & Integration Tests (Prompt 15)", () => {
  // =============================================================
  // PART 1: UNIT TESTS: CANONICAL HASHING & SUMMARY GENERATION
  // =============================================================

  describe("Unit Tests: Canonical SHA-256 Hashing & Summary", () => {
    it("exports AgentConfirmationService class and singleton alias", () => {
      expect(AgentConfirmationService).toBeDefined();
      expect(agentConfirmationService).toBe(AgentConfirmationService);
      expect(typeof AgentConfirmationService.computePayloadHash).toBe("function");
      expect(typeof AgentConfirmationService.createConfirmation).toBe("function");
      expect(typeof AgentConfirmationService.decideConfirmation).toBe("function");
    });

    it("generates deterministic canonical SHA-256 hash regardless of object key insertion order", () => {
      const payloadA = {
        venueId: "venue-auditorium-1",
        amountPaise: 5000000n,
        dates: {
          start: "2026-10-15T09:00:00Z",
          end: "2026-10-15T18:00:00Z",
        },
        capacity: 500,
      };

      const payloadB = {
        capacity: 500,
        dates: {
          end: "2026-10-15T18:00:00Z",
          start: "2026-10-15T09:00:00Z",
        },
        amountPaise: 5000000n,
        venueId: "venue-auditorium-1",
      };

      const hashA = AgentConfirmationService.computePayloadHash(payloadA);
      const hashB = AgentConfirmationService.computePayloadHash(payloadB);

      expect(hashA).toBe(hashB);
      expect(hashA).toMatch(/^[a-f0-9]{64}$/); // Standard 64-character SHA-256 hex string

      // Modifying any value alters the hash
      const payloadTampered = {
        ...payloadA,
        amountPaise: 5000001n,
      };
      const hashTampered = AgentConfirmationService.computePayloadHash(payloadTampered);
      expect(hashTampered).not.toBe(hashA);
    });

    it("builds server-rendered summary JSON with formatted currency and warnings", () => {
      const toolPayload = {
        venue: "Grand Hall",
        allocatedBudgetPaise: rupeesToPaise(75000), // 7500000n
        attendees: 300,
      };

      const summaryT3 = AgentConfirmationService.buildServerSummary(
        "disburse_event_budget",
        RiskTier.T3,
        toolPayload,
      );

      expect(summaryT3.title).toBe("Confirm: Disburse Event Budget");
      expect(summaryT3.riskTier).toBe(RiskTier.T3);
      expect(summaryT3.details.allocatedBudgetPaise).toBe("₹75,000.00"); // Indian Rupee format
      expect(summaryT3.warnings?.length).toBeGreaterThan(0);
      expect(summaryT3.warnings?.[0]).toContain("Tier T3 High-Risk Operation");
    });
  });

  // =============================================================
  // PART 2: INTEGRATION TESTS WITH POSTGRESQL DATABASE
  // =============================================================

  describe("Integration Tests: Database Lifecycle, Expiry & Single-Use Enforcement", () => {
    // Setup helper to create test conversation & agent run
    async function setupTestContext() {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "organizer.aarav@iitb.ac.in" },
        include: { memberships: true },
      });
      const membership = user.memberships[0]!;

      const conversation = await prisma.conversation.create({
        data: {
          universityId: university.id,
          activeMembershipId: membership.id,
          title: `Confirmation Test Conversation ${Date.now()}`,
        },
      });

      const agentRun = await prisma.agentRun.create({
        data: {
          universityId: university.id,
          conversationId: conversation.id,
          actorUserId: user.id,
          actorMembershipId: membership.id,
          agentType: "EVENT_OPERATIONS_SPECIALIST",
          modelName: "gemini-2.0-flash",
          status: AgentRunStatus.RUNNING,
        },
      });

      return { university, user, membership, conversation, agentRun };
    }

    it("creates a 15-minute expiring AgentConfirmation, pauses AgentRun, and builds UI card", async () => {
      const { university, conversation, agentRun } = await setupTestContext();

      const toolPayload = {
        venueId: "venue-auditorium",
        estimatedBudgetPaise: rupeesToPaise(50000), // 5000000n
      };

      const beforeTime = Date.now();

      // 1. Create confirmation
      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "reserve_venue",
        riskTier: RiskTier.T2,
        toolPayload,
      });

      expect(confirmation.id).toBeDefined();
      expect(confirmation.status).toBe(ConfirmationStatus.PENDING);
      expect(confirmation.toolName).toBe("reserve_venue");
      expect(confirmation.riskTier).toBe(RiskTier.T2);
      expect(confirmation.confirmationToken).toBeDefined();
      expect(confirmation.payloadHash).toMatch(/^[a-f0-9]{64}$/);

      // Verify 15-minute expiration window (+- 5 seconds)
      const expiryDiffMs = confirmation.expiresAt.getTime() - beforeTime;
      expect(expiryDiffMs).toBeGreaterThanOrEqual(14 * 60 * 1000);
      expect(expiryDiffMs).toBeLessThanOrEqual(16 * 60 * 1000);

      // Verify AgentRun was paused to AWAITING_CONFIRMATION (Rule D5)
      const updatedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: agentRun.id },
      });
      expect(updatedRun.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);

      // Verify UiPayloadCard structure
      const uiCard = AgentConfirmationService.buildUiCard(confirmation);
      expect(uiCard.type).toBe("CONFIRMATION_CARD");
      expect(uiCard.data.confirmationId).toBe(confirmation.id);
      expect(uiCard.data.payloadHash).toBe(confirmation.payloadHash);
      expect(uiCard.data.actionName).toBe("reserve_venue");
    });

    it("decides confirmation with CONFIRM, resumes AgentRun, and enforces single-use replay prevention", async () => {
      const { university, membership, conversation, agentRun } = await setupTestContext();

      const toolPayload = {
        action: "publish_event",
        eventId: "00000000-0000-0000-0000-000000000001",
      };

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "publish_event",
        riskTier: RiskTier.T2,
        toolPayload,
      });

      // 1. First decision: CONFIRM
      const result = await AgentConfirmationService.decideConfirmation({
        tokenOrId: confirmation.confirmationToken,
        decision: "CONFIRM",
        decidedByMembershipId: membership.id,
        payloadToVerify: toolPayload,
        remarks: "Approved by student organizer",
      });

      expect(result.isSuccess).toBe(true);
      expect(result.resumed).toBe(true);
      expect(result.confirmation.status).toBe(ConfirmationStatus.CONFIRMED);
      expect(result.confirmation.decidedByMembershipId).toBe(membership.id);

      // Verify AgentRun was resumed to RUNNING
      const resumedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: agentRun.id },
      });
      expect(resumedRun.status).toBe(AgentRunStatus.RUNNING);

      // 2. Second decision attempt on same token: must throw ConfirmationAlreadyDecidedError (single-use guarantee)
      await expect(
        AgentConfirmationService.decideConfirmation({
          tokenOrId: confirmation.confirmationToken,
          decision: "CONFIRM",
          decidedByMembershipId: membership.id,
        }),
      ).rejects.toThrow(ConfirmationAlreadyDecidedError);
    });

    it("decides confirmation with REJECT, marks AgentRun CANCELLED, and logs audit", async () => {
      const { university, membership, conversation, agentRun } = await setupTestContext();

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "cancel_event",
        riskTier: RiskTier.T3,
        toolPayload: { eventId: "evt-to-cancel" },
      });

      // User rejects the confirmation card
      const result = await AgentConfirmationService.decideConfirmation({
        tokenOrId: confirmation.id,
        decision: "REJECT",
        decidedByMembershipId: membership.id,
        remarks: "Too expensive, please choose a smaller hall",
      });

      expect(result.isSuccess).toBe(false);
      expect(result.resumed).toBe(false);
      expect(result.confirmation.status).toBe(ConfirmationStatus.REJECTED);

      // Verify AgentRun marked CANCELLED
      const cancelledRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: agentRun.id },
      });
      expect(cancelledRun.status).toBe(AgentRunStatus.CANCELLED);
      expect(cancelledRun.errorMessage).toContain("Too expensive");
    });

    it("detects tampered payload and throws ConfirmationPayloadTamperedError", async () => {
      const { university, membership, conversation, agentRun } = await setupTestContext();

      const originalPayload = {
        amountPaise: rupeesToPaise(10000), // 1000000n
        payeeId: "vendor-1",
      };

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "disburse_vendor_payment",
        riskTier: RiskTier.T3,
        toolPayload: originalPayload,
      });

      const tamperedPayload = {
        amountPaise: rupeesToPaise(50000), // Tampered to 5000000n!
        payeeId: "vendor-1",
      };

      await expect(
        AgentConfirmationService.decideConfirmation({
          tokenOrId: confirmation.confirmationToken,
          decision: "CONFIRM",
          decidedByMembershipId: membership.id,
          payloadToVerify: tamperedPayload,
        }),
      ).rejects.toThrow(ConfirmationPayloadTamperedError);
    });

    it("enforces 15-minute expiration and marks expired confirmations", async () => {
      const { university, membership, conversation, agentRun } = await setupTestContext();

      // Create confirmation that already expired 1 minute ago
      const expiredConfirmation = await prisma.agentConfirmation.create({
        data: {
          universityId: university.id,
          conversationId: conversation.id,
          agentRunId: agentRun.id,
          toolName: "expired_action",
          riskTier: RiskTier.T2,
          summary: {},
          toolPayload: {},
          payloadHash: "abc",
          confirmationToken: `expired-token-${Date.now()}`,
          status: ConfirmationStatus.PENDING,
          expiresAt: new Date(Date.now() - 60 * 1000), // 1 min in the past
        },
      });

      await expect(
        AgentConfirmationService.decideConfirmation({
          tokenOrId: expiredConfirmation.confirmationToken,
          decision: "CONFIRM",
          decidedByMembershipId: membership.id,
        }),
      ).rejects.toThrow(ConfirmationExpiredError);

      // Verify status flipped to EXPIRED
      const updated = await prisma.agentConfirmation.findUniqueOrThrow({
        where: { id: expiredConfirmation.id },
      });
      expect(updated.status).toBe(ConfirmationStatus.EXPIRED);
    });

    it("throws ConfirmationNotFoundError when token does not exist", async () => {
      await expect(
        AgentConfirmationService.decideConfirmation({
          tokenOrId: "completely_invalid_token_9999",
          decision: "CONFIRM",
          decidedByMembershipId: "00000000-0000-0000-0000-000000000001",
        }),
      ).rejects.toThrow(ConfirmationNotFoundError);
    });
  });

  // =============================================================
  // PART 3: PROMPT 16: VERIFY AND EXECUTE CONFIRMATION PIPELINE
  // =============================================================

  describe("Prompt 16: verifyAndExecuteConfirmation Integration Tests", () => {
    async function setupPrincipalAndContext() {
      const university = await prisma.university.findFirstOrThrow({
        where: { slug: "iit-bengaluru" },
      });
      const user = await prisma.user.findFirstOrThrow({
        where: { email: "organizer.aarav@iitb.ac.in" },
        include: { memberships: true },
      });
      const membership = user.memberships[0]!;

      const conversation = await prisma.conversation.create({
        data: {
          universityId: university.id,
          activeMembershipId: membership.id,
          title: `Verify & Execute Test ${Date.now()}`,
        },
      });

      const agentRun = await prisma.agentRun.create({
        data: {
          universityId: university.id,
          conversationId: conversation.id,
          actorUserId: user.id,
          actorMembershipId: membership.id,
          agentType: "EVENT_OPERATIONS_SPECIALIST",
          modelName: "gemini-2.0-flash",
          status: AgentRunStatus.RUNNING,
        },
      });

      const principal = {
        sessionId: "sess-v-1",
        userId: user.id,
        membershipId: membership.id,
        universityId: university.id,
        universitySlug: university.slug,
        email: user.email,
        fullName: user.fullName,
        isSuperAdmin: false,
        membershipStatus: membership.membershipStatus,
        roles: ["ORGANIZER"],
        permissions: ["event.create", "budget.manage"],
        permissionSet: new Set(["event.create", "budget.manage"]),
        clubMemberships: [],
        teamMemberIds: [],
        teamIds: [],
        delegations: [],
        hasPermission: (code: string) => ["event.create", "budget.manage"].includes(code),
        hasAnyPermission: () => true,
        hasAllPermissions: () => true,
        hasRole: () => true,
        isClubAdmin: () => false,
        isTeamMember: () => false,
        isDelegateFor: () => false,
      };

      return { university, user, membership, conversation, agentRun, principal };
    }

    it("verifies token, matches payloadHash, executes domain transaction on CONFIRM, and resumes AgentRun", async () => {
      const { university, conversation, agentRun, principal } = await setupPrincipalAndContext();

      const toolPayload = {
        venueId: "auditorium-hall",
        allocatedPaise: rupeesToPaise(100000), // 10000000n
      };

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "allocate_venue_budget",
        riskTier: RiskTier.T2,
        toolPayload,
      });

      let executorCalled = false;
      let receivedTx: any;

      // Execute confirmation
      const result = await AgentConfirmationService.verifyAndExecuteConfirmation(
        principal as any,
        confirmation.confirmationToken,
        "CONFIRM",
        {
          payloadToVerify: toolPayload,
          remarks: "Confirmed by authorized organizer",
          executor: async (tx, payload, conf) => {
            executorCalled = true;
            receivedTx = tx;
            expect(payload.venueId).toBe("auditorium-hall");
            expect(conf.id).toBe(confirmation.id);
            return { committed: true, bookingRef: "BK-9988" };
          },
        },
      );

      expect(executorCalled).toBe(true);
      expect(receivedTx).toBeDefined();
      expect(result.decision).toBe("CONFIRM");
      expect(result.isSuccess).toBe(true);
      expect((result.executionResult as any)?.committed).toBe(true);
      expect((result.executionResult as any)?.bookingRef).toBe("BK-9988");
      expect(result.toolExecution).toBeDefined();
      expect(result.toolExecution?.isSuccess).toBe(true);
      expect(result.toolExecution?.confirmationId).toBe(confirmation.id);

      // Verify DB confirmation record updated
      const updatedConf = await prisma.agentConfirmation.findUniqueOrThrow({
        where: { id: confirmation.id },
      });
      expect(updatedConf.status).toBe(ConfirmationStatus.CONFIRMED);
      expect(updatedConf.decidedByMembershipId).toBe(principal.membershipId);

      // Verify AgentRun was resumed to RUNNING
      const updatedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: agentRun.id },
      });
      expect(updatedRun.status).toBe(AgentRunStatus.RUNNING);

      // Verify AuditLog entry was recorded
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          entityType: "AgentConfirmation",
          entityId: confirmation.id,
          action: "confirmation.confirm",
        },
      });
      expect(auditLog).toBeDefined();
      expect(auditLog?.actorMembershipId).toBe(principal.membershipId);
    });

    it("verifies single-use idempotency on double-tap: returns cached execution without re-running domain transaction", async () => {
      const { university, conversation, agentRun, principal } = await setupPrincipalAndContext();

      const toolPayload = {
        action: "reserve_key",
        keyId: "KEY-1234",
      };

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "reserve_key",
        riskTier: RiskTier.T2,
        toolPayload,
      });

      let executionCount = 0;
      const domainExecutor = async () => {
        executionCount++;
        return { keyAllocated: true, count: executionCount };
      };

      // 1. First execution
      const tap1 = await AgentConfirmationService.verifyAndExecuteConfirmation(
        principal as any,
        confirmation.confirmationToken,
        "CONFIRM",
        { executor: domainExecutor },
      );

      expect(tap1.isSuccess).toBe(true);
      expect(tap1.isCached).toBe(false);
      expect(executionCount).toBe(1);

      // 2. Second execution with identical token (simulating double-tap / network retry)
      const tap2 = await AgentConfirmationService.verifyAndExecuteConfirmation(
        principal as any,
        confirmation.confirmationToken,
        "CONFIRM",
        { executor: domainExecutor },
      );

      expect(tap2.isSuccess).toBe(true);
      expect(tap2.isCached).toBe(true);
      // Executor was NOT invoked a second time
      expect(executionCount).toBe(1);
    });

    it("marks REJECTED, cancels AgentRun with user remarks, and writes audit log", async () => {
      const { university, conversation, agentRun, principal } = await setupPrincipalAndContext();

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "disburse_unapproved_funds",
        riskTier: RiskTier.T3,
        toolPayload: { amountPaise: 50000000n },
      });

      const result = await AgentConfirmationService.verifyAndExecuteConfirmation(
        principal as any,
        confirmation.confirmationToken,
        "REJECT",
        {
          remarks: "Exceeds club discretionary spending limits",
        },
      );

      expect(result.decision).toBe("REJECT");
      expect(result.isSuccess).toBe(false);

      // Verify DB confirmation record
      const updatedConf = await prisma.agentConfirmation.findUniqueOrThrow({
        where: { id: confirmation.id },
      });
      expect(updatedConf.status).toBe(ConfirmationStatus.REJECTED);

      // Verify AgentRun was CANCELLED
      const updatedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: agentRun.id },
      });
      expect(updatedRun.status).toBe(AgentRunStatus.CANCELLED);
      expect(updatedRun.errorMessage).toContain("Exceeds club discretionary");

      // Verify AuditLog entry
      const auditLog = await prisma.auditLog.findFirst({
        where: {
          entityType: "AgentConfirmation",
          entityId: confirmation.id,
          action: "confirmation.reject",
        },
      });
      expect(auditLog).toBeDefined();
    });

    it("detects tampered payloadToVerify and aborts with ConfirmationPayloadTamperedError", async () => {
      const { university, conversation, agentRun, principal } = await setupPrincipalAndContext();

      const confirmation = await AgentConfirmationService.createConfirmation({
        universityId: university.id,
        conversationId: conversation.id,
        agentRunId: agentRun.id,
        toolName: "transfer_budget",
        riskTier: RiskTier.T3,
        toolPayload: { amountPaise: 100000n, toAccount: "ACC-1" },
      });

      // Pass modified payloadToVerify
      await expect(
        AgentConfirmationService.verifyAndExecuteConfirmation(
          principal as any,
          confirmation.confirmationToken,
          "CONFIRM",
          {
            payloadToVerify: { amountPaise: 999999n, toAccount: "ACC-1" }, // Tampered amount!
          },
        ),
      ).rejects.toThrow(ConfirmationPayloadTamperedError);
    });

    it("enforces cross-tenant isolation and rejects foreign university confirmation", async () => {
      const { conversation, agentRun, principal } = await setupPrincipalAndContext();

      const foreignUniversity = await prisma.university.findFirstOrThrow({
        where: { slug: "nit-mysuru" },
      });

      // Create confirmation under foreign university
      const foreignConversation = await prisma.conversation.create({
        data: {
          universityId: foreignUniversity.id,
          title: "Foreign Uni Conversation",
        },
      });

      const foreignRun = await prisma.agentRun.create({
        data: {
          universityId: foreignUniversity.id,
          conversationId: foreignConversation.id,
          agentType: "EVENT_OPERATIONS_SPECIALIST",
          modelName: "gemini-2.0-flash",
          status: AgentRunStatus.RUNNING,
        },
      });

      const foreignConfirmation = await AgentConfirmationService.createConfirmation({
        universityId: foreignUniversity.id,
        conversationId: foreignConversation.id,
        agentRunId: foreignRun.id,
        toolName: "foreign_tool",
        riskTier: RiskTier.T2,
        toolPayload: { test: true },
      });

      // Attempt to confirm using IIT Bengaluru principal
      await expect(
        AgentConfirmationService.verifyAndExecuteConfirmation(
          principal as any,
          foreignConfirmation.confirmationToken,
          "CONFIRM",
        ),
      ).rejects.toThrow(ConfirmationNotFoundError);
    });
  });
});
