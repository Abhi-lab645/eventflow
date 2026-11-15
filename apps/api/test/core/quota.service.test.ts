import { describe, it, expect, beforeAll, beforeEach, afterAll } from "vitest";
import request from "supertest";
import express from "express";
import { prisma, AgentRunStatus } from "@eventflow/db";
import {
  TenantQuotaService,
  tenantQuotaService,
  TenantQuotaExceededError,
  calculateTokenSpendPaise,
  getNextMidnightUtc,
  DEFAULT_DAILY_TOKEN_LIMIT,
  DEFAULT_DAILY_SPEND_CAP_PAISE,
} from "../../src/core/quota.service";
import { correlationIdMiddleware, globalErrorHandler } from "../../src/server";

describe("TenantQuotaService Unit & Integration Tests (Prompt 20)", () => {
  let universityId: string;
  let testConversationId: string;
  let testAgentRunId: string;

  beforeAll(async () => {
    // Fetch seeded IIT Bengaluru university
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    universityId = university.id;

    const user = await prisma.user.findFirstOrThrow({
      where: { email: "organizer.aarav@iitb.ac.in" },
      include: { memberships: true },
    });
    const membership = user.memberships[0]!;

    const conversation = await prisma.conversation.create({
      data: {
        universityId,
        activeMembershipId: membership.id,
        title: `Quota Test Chat ${Date.now()}`,
      },
    });
    testConversationId = conversation.id;

    const agentRun = await prisma.agentRun.create({
      data: {
        universityId,
        conversationId: conversation.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: "EVENT_OPERATIONS_SPECIALIST",
        modelName: "gemini-2.5-pro",
        status: AgentRunStatus.RUNNING,
      },
    });
    testAgentRunId = agentRun.id;
  });

  beforeEach(async () => {
    // Reset quota for clean isolated test runs
    await TenantQuotaService.resetDailyUsage(universityId);
    await TenantQuotaService.updateQuotaConfig(universityId, {
      dailyTokenLimit: DEFAULT_DAILY_TOKEN_LIMIT,
      dailySpendCapPaise: DEFAULT_DAILY_SPEND_CAP_PAISE,
      hardStopEnabled: true,
    });
  });

  // =============================================================
  // PART 1: UNIT TESTS: DEFAULTS & COST CALCULATIONS
  // =============================================================

  describe("Part 1: Unit Tests: Defaults & Cost Calculations", () => {
    it("exports TenantQuotaService and alias instance", () => {
      expect(TenantQuotaService).toBeDefined();
      expect(tenantQuotaService).toBe(TenantQuotaService);
      expect(typeof TenantQuotaService.checkQuota).toBe("function");
      expect(typeof TenantQuotaService.recordUsage).toBe("function");
    });

    it("has expected default limits (1M tokens, Rs 5,000 spend cap in paise)", () => {
      expect(DEFAULT_DAILY_TOKEN_LIMIT).toBe(1_000_000);
      expect(DEFAULT_DAILY_SPEND_CAP_PAISE).toBe(500_000n);
    });

    it("calculateTokenSpendPaise calculates accurate cost in paise across AI models", () => {
      // Zero tokens -> 0 paise
      expect(calculateTokenSpendPaise("gemini-2.5-flash", 0, 0)).toBe(0n);

      // gemini-2.5-flash: 10,000 prompt (70 paise) + 5,000 completion (130 paise) = 200 paise
      const flashCost = calculateTokenSpendPaise("gemini-2.5-flash", 10_000, 5_000);
      expect(flashCost).toBe(200n);

      // gemini-2.5-pro: 10,000 prompt (1,100 paise) + 2,000 completion (860 paise) = 1,960 paise
      const proCost = calculateTokenSpendPaise("gemini-2.5-pro", 10_000, 2_000);
      expect(proCost).toBe(1960n);

      // gpt-4o: 5,000 prompt (1,100 paise) + 1,000 completion (880 paise) = 1,980 paise
      const gptCost = calculateTokenSpendPaise("gpt-4o", 5_000, 1_000);
      expect(gptCost).toBe(1980n);

      // Unknown model falls back to default pricing
      const defaultCost = calculateTokenSpendPaise("custom-local-model", 10_000, 10_000);
      expect(defaultCost).toBe(400n); // (10 * 10) + (10 * 30) = 400 paise
    });

    it("getNextMidnightUtc returns a valid future UTC timestamp at 00:00:00.000", () => {
      const now = new Date("2026-11-13T12:00:00.000Z");
      const nextMidnight = getNextMidnightUtc(now);

      expect(nextMidnight.toISOString()).toBe("2026-11-14T00:00:00.000Z");
      expect(nextMidnight.getTime()).toBeGreaterThan(now.getTime());
    });
  });

  // =============================================================
  // PART 2: INITIALIZATION & RETRIEVAL
  // =============================================================

  describe("Part 2: Quota Initialization & Retrieval", () => {
    it("getOrCreateQuota initializes a default TenantAiQuota record in DB when none exists", async () => {
      const quota = await TenantQuotaService.getOrCreateQuota(universityId);

      expect(quota).toBeDefined();
      expect(quota.universityId).toBe(universityId);
      expect(quota.dailyTokenLimit).toBe(DEFAULT_DAILY_TOKEN_LIMIT);
      expect(quota.dailySpendCapPaise).toBe(DEFAULT_DAILY_SPEND_CAP_PAISE);
      expect(quota.tokensUsedToday).toBe(0);
      expect(quota.spendTodayPaise).toBe(0n);
      expect(quota.hardStopEnabled).toBe(true);
      expect(quota.quotaResetAt.getTime()).toBeGreaterThan(Date.now());
    });

    it("subsequent calls return the existing quota record", async () => {
      const quota1 = await TenantQuotaService.getOrCreateQuota(universityId);
      const quota2 = await TenantQuotaService.getOrCreateQuota(universityId);

      expect(quota1.id).toBe(quota2.id);
    });
  });

  // =============================================================
  // PART 3: PRE-RUN CHECK (checkQuota)
  // =============================================================

  describe("Part 3: Pre-Run Check (checkQuota)", () => {
    it("permits AgentRun when usage is well within daily limits", async () => {
      const result = await TenantQuotaService.checkQuota({
        universityId,
        estimatedTokens: 5_000,
        estimatedPaise: 200n,
      });

      expect(result.allowed).toBe(true);
      expect(result.universityId).toBe(universityId);
      expect(result.tokensUsedToday).toBe(0);
      expect(result.dailyTokenLimit).toBe(DEFAULT_DAILY_TOKEN_LIMIT);
      expect(result.remainingTokens).toBe(DEFAULT_DAILY_TOKEN_LIMIT);
      expect(result.remainingSpendPaise).toBe(DEFAULT_DAILY_SPEND_CAP_PAISE);
    });

    it("throws TenantQuotaExceededError when daily token limit is exceeded", async () => {
      // Set tokens used to exceed limit
      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: { tokensUsedToday: DEFAULT_DAILY_TOKEN_LIMIT + 100 },
      });

      await expect(TenantQuotaService.checkQuota({ universityId })).rejects.toThrow(
        TenantQuotaExceededError,
      );

      try {
        await TenantQuotaService.checkQuota({ universityId });
      } catch (err: any) {
        expect(err).toBeInstanceOf(TenantQuotaExceededError);
        expect(err.quotaType).toBe("TOKENS");
        expect(err.currentUsage).toBe(DEFAULT_DAILY_TOKEN_LIMIT + 100);
        expect(err.limit).toBe(DEFAULT_DAILY_TOKEN_LIMIT);
        expect(err.message).toContain("exceeded daily AI quota for TOKENS");
      }
    });

    it("throws TenantQuotaExceededError when estimated tokens project an overrun", async () => {
      // Set tokens to 995,000 of 1,000,000 limit
      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: { tokensUsedToday: 995_000 },
      });

      // Request estimating 10,000 tokens (would push total to 1,005,000)
      await expect(
        TenantQuotaService.checkQuota({
          universityId,
          estimatedTokens: 10_000,
        }),
      ).rejects.toThrow(TenantQuotaExceededError);
    });

    it("throws TenantQuotaExceededError when daily spend cap (paise) is exceeded", async () => {
      // Set spend to exceed cap (500,000n paise = ₹5,000)
      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: { spendTodayPaise: 500_500n },
      });

      await expect(TenantQuotaService.checkQuota({ universityId })).rejects.toThrow(
        TenantQuotaExceededError,
      );

      try {
        await TenantQuotaService.checkQuota({ universityId });
      } catch (err: any) {
        expect(err).toBeInstanceOf(TenantQuotaExceededError);
        expect(err.quotaType).toBe("SPEND");
        expect(err.currentUsage).toBe(500_500n);
        expect(err.message).toContain("exceeded daily AI quota for SPEND");
      }
    });

    it("throws TenantQuotaExceededError with BOTH when both limits are breached", async () => {
      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: {
          tokensUsedToday: DEFAULT_DAILY_TOKEN_LIMIT + 1000,
          spendTodayPaise: DEFAULT_DAILY_SPEND_CAP_PAISE + 1000n,
        },
      });

      try {
        await TenantQuotaService.checkQuota({ universityId });
      } catch (err: any) {
        expect(err).toBeInstanceOf(TenantQuotaExceededError);
        expect(err.quotaType).toBe("BOTH");
      }
    });

    it("allows execution when hardStopEnabled is false even if limits are exceeded (Soft Cap)", async () => {
      await TenantQuotaService.updateQuotaConfig(universityId, {
        hardStopEnabled: false,
      });

      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: {
          tokensUsedToday: DEFAULT_DAILY_TOKEN_LIMIT + 50_000,
          spendTodayPaise: DEFAULT_DAILY_SPEND_CAP_PAISE + 10_000n,
        },
      });

      const result = await TenantQuotaService.checkQuota({ universityId });
      expect(result.allowed).toBe(true);
      expect(result.hardStopEnabled).toBe(false);
    });
  });

  // =============================================================
  // PART 4: POST-RUN USAGE RECORDING (recordUsage)
  // =============================================================

  describe("Part 4: Post-Run Usage Recording (recordUsage)", () => {
    it("atomically increments tokensUsedToday and spendTodayPaise upon completion", async () => {
      const result = await TenantQuotaService.recordUsage({
        universityId,
        modelName: "gemini-2.5-flash",
        promptTokens: 8_000,
        completionTokens: 2_000,
      });

      expect(result.tokensAdded).toBe(10_000);
      expect(result.totalTokensToday).toBe(10_000);
      // flash cost: (8 * 7) + (2 * 26) = 56 + 52 = 108 paise
      expect(result.spendPaiseAdded).toBe(108n);
      expect(result.totalSpendTodayPaise).toBe(108n);
      expect(result.isExceeded).toBe(false);

      // Verify in PostgreSQL database
      const dbQuota = await prisma.tenantAiQuota.findUniqueOrThrow({
        where: { universityId },
      });
      expect(dbQuota.tokensUsedToday).toBe(10_000);
      expect(dbQuota.spendTodayPaise).toBe(108n);
    });

    it("accumulates multiple sequential runs accurately", async () => {
      // Run 1: 5,000 tokens
      await TenantQuotaService.recordUsage({
        universityId,
        modelName: "gemini-2.5-flash",
        promptTokens: 4_000,
        completionTokens: 1_000,
      });

      // Run 2: 15,000 tokens
      const result2 = await TenantQuotaService.recordUsage({
        universityId,
        modelName: "gemini-2.5-flash",
        promptTokens: 10_000,
        completionTokens: 5_000,
      });

      expect(result2.totalTokensToday).toBe(20_000);
      const dbQuota = await prisma.tenantAiQuota.findUniqueOrThrow({
        where: { universityId },
      });
      expect(dbQuota.tokensUsedToday).toBe(20_000);
    });

    it("updates AgentRun promptTokens, completionTokens, and totalTokens in DB when agentRunId provided", async () => {
      await TenantQuotaService.recordUsage({
        universityId,
        agentRunId: testAgentRunId,
        modelName: "gemini-2.5-pro",
        promptTokens: 12_500,
        completionTokens: 3_500,
      });

      const updatedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: testAgentRunId },
      });

      expect(updatedRun.promptTokens).toBe(12_500);
      expect(updatedRun.completionTokens).toBe(3_500);
      expect(updatedRun.totalTokens).toBe(16_000);
    });

    it("accepts explicit spendPaise override when provided", async () => {
      const result = await TenantQuotaService.recordUsage({
        universityId,
        promptTokens: 1_000,
        completionTokens: 500,
        spendPaise: 999n, // explicit override
      });

      expect(result.spendPaiseAdded).toBe(999n);
      expect(result.totalSpendTodayPaise).toBe(999n);
    });
  });

  // =============================================================
  // PART 5: DAILY RESET HANDLING
  // =============================================================

  describe("Part 5: Daily Reset Handling", () => {
    it("automatically resets counters to zero when quotaResetAt has elapsed", async () => {
      // 1. Accumulate usage
      await TenantQuotaService.recordUsage({
        universityId,
        promptTokens: 50_000,
        completionTokens: 10_000,
        spendPaise: 5_000n,
      });

      // 2. Artificially set quotaResetAt in the past (yesterday)
      const yesterday = new Date(Date.now() - 3600 * 1000 * 24);
      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: { quotaResetAt: yesterday },
      });

      // 3. Next getOrCreateQuota / checkQuota triggers auto-reset
      const refreshedQuota = await TenantQuotaService.getOrCreateQuota(universityId);

      expect(refreshedQuota.tokensUsedToday).toBe(0);
      expect(refreshedQuota.spendTodayPaise).toBe(0n);
      expect(refreshedQuota.quotaResetAt.getTime()).toBeGreaterThan(Date.now());
    });
  });

  // =============================================================
  // PART 6: CONFIGURATION & MANAGEMENT
  // =============================================================

  describe("Part 6: Configuration & Management", () => {
    it("updateQuotaConfig updates custom limits and toggles hardStopEnabled", async () => {
      const customTokenLimit = 2_500_000;
      const customSpendCap = 1_000_000n; // ₹10,000

      const updated = await TenantQuotaService.updateQuotaConfig(universityId, {
        dailyTokenLimit: customTokenLimit,
        dailySpendCapPaise: customSpendCap,
        hardStopEnabled: false,
      });

      expect(updated.dailyTokenLimit).toBe(customTokenLimit);
      expect(updated.dailySpendCapPaise).toBe(customSpendCap);
      expect(updated.hardStopEnabled).toBe(false);
    });

    it("resetDailyUsage manually wipes usage counters back to zero", async () => {
      await TenantQuotaService.recordUsage({
        universityId,
        promptTokens: 10_000,
        spendPaise: 500n,
      });

      const reset = await TenantQuotaService.resetDailyUsage(universityId);
      expect(reset.tokensUsedToday).toBe(0);
      expect(reset.spendTodayPaise).toBe(0n);
    });
  });

  // =============================================================
  // PART 7: EXPRESS GLOBAL ERROR HANDLER INTEGRATION
  // =============================================================

  describe("Part 7: Express Global Error Handler Integration (HTTP 429)", () => {
    it("formats TenantQuotaExceededError as HTTP 429 Too Many Requests with TENANT_QUOTA_EXCEEDED", async () => {
      const testServer = express();
      testServer.use(correlationIdMiddleware);
      testServer.use(express.json());

      testServer.get("/test/ai-run", async (_req, _res, next) => {
        try {
          throw new TenantQuotaExceededError(
            universityId,
            "TOKENS",
            1_050_000,
            1_000_000,
            new Date("2026-11-14T00:00:00.000Z"),
          );
        } catch (err) {
          next(err);
        }
      });

      testServer.use(globalErrorHandler);

      const res = await request(testServer)
        .get("/test/ai-run")
        .set("x-correlation-id", "quota-trace-123");

      expect(res.status).toBe(429);
      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe("TENANT_QUOTA_EXCEEDED");
      expect(res.body.error.quotaType).toBe("TOKENS");
      expect(res.body.error.currentUsage).toBe("1050000");
      expect(res.body.error.limit).toBe("1000000");
      expect(res.body.error.resetAt).toBe("2026-11-14T00:00:00.000Z");
      expect(res.body.error.correlationId).toBe("quota-trace-123");
    });
  });

  afterAll(async () => {
    if (universityId) {
      await TenantQuotaService.resetDailyUsage(universityId);
      await TenantQuotaService.updateQuotaConfig(universityId, {
        hardStopEnabled: true,
        dailyTokenLimit: DEFAULT_DAILY_TOKEN_LIMIT,
        dailySpendCapPaise: DEFAULT_DAILY_SPEND_CAP_PAISE,
      });
    }
    if (testAgentRunId) {
      await prisma.agentRun.deleteMany({ where: { id: testAgentRunId } }).catch(() => {});
    }
    if (testConversationId) {
      await prisma.conversation.deleteMany({ where: { id: testConversationId } }).catch(() => {});
    }
  });
});
