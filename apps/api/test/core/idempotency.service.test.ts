import { describe, it, expect, vi } from "vitest";
import { prisma } from "@eventflow/db";
import {
  IdempotencyService,
  idempotencyService,
  ConcurrentExecutionError,
  IdempotencyConflictError,
} from "../../src/core/idempotency.service";

describe("IdempotencyService Unit & Integration Tests", () => {
  // =============================================================
  // PART 1: KEY GENERATION UNIT TESTS
  // =============================================================

  describe("Key Generation Helpers", () => {
    it("generates deterministic AI agent tool execution keys", () => {
      const runId = "00000000-0000-0000-0000-000000000001";
      const key = IdempotencyService.generateToolKey(runId, 2, "book_venue");
      expect(key).toBe(`tool:${runId}:2:book_venue`);
    });

    it("generates deterministic human confirmation decision keys", () => {
      const confId = "00000000-0000-0000-0000-000000000002";
      const membershipId = "00000000-0000-0000-0000-000000000003";

      const keyWithoutActor = IdempotencyService.generateConfirmationKey(confId);
      expect(keyWithoutActor).toBe(`confirm:${confId}`);

      const keyWithActor = IdempotencyService.generateConfirmationKey(confId, membershipId);
      expect(keyWithActor).toBe(`confirm:${confId}:${membershipId}`);
    });

    it("generates deterministic HTTP header keys", () => {
      const headerVal = "client-uuid-12345";
      const userId = "00000000-0000-0000-0000-000000000004";

      const keyAnon = IdempotencyService.generateHttpKey(headerVal);
      expect(keyAnon).toBe(`http:${headerVal}`);

      const keyUser = IdempotencyService.generateHttpKey(headerVal, userId);
      expect(keyUser).toBe(`http:${userId}:${headerVal}`);
    });

    it("exports singleton instance alias", () => {
      expect(idempotencyService).toBeInstanceOf(IdempotencyService);
    });
  });

  // =============================================================
  // PART 2: DATABASE INTEGRATION TESTS (TOOL & CONFIRMATION DEDUPLICATION)
  // =============================================================

  describe("Integration Tests: Database Enforcement & Execution Deduplication", () => {
    it("prevents duplicate tool execution by caching and returning previous result", async () => {
      const runId = `run-${Date.now()}`;
      const toolKey = IdempotencyService.generateToolKey(runId, 1, "reserve_budget");

      const executionSpy = vi.fn().mockResolvedValue({
        bookingId: "b-999",
        allocatedPaise: 5000000n, // BigInt support
        venue: "Auditorium Main Hall",
      });

      // 1. First execution
      const result1 = await IdempotencyService.execute(
        {
          idempotencyKey: toolKey,
          requestPath: "tools/reserve_budget",
          requestParams: { amountPaise: 5000000n, department: "CSE" },
        },
        executionSpy,
      );

      expect(executionSpy).toHaveBeenCalledTimes(1);
      expect(result1.isCached).toBe(false);
      expect(result1.responseStatus).toBe(200);
      expect((result1.result as any).bookingId).toBe("b-999");

      // 2. Second execution with the identical tool key (simulating replayed step)
      const result2 = await IdempotencyService.execute(
        {
          idempotencyKey: toolKey,
          requestPath: "tools/reserve_budget",
          requestParams: { amountPaise: 5000000n, department: "CSE" },
        },
        executionSpy,
      );

      // Verify underlying callback was NOT called again
      expect(executionSpy).toHaveBeenCalledTimes(1);
      expect(result2.isCached).toBe(true);
      expect(result2.responseStatus).toBe(200);
      expect((result2.result as any).bookingId).toBe("b-999");
      expect((result2.result as any).allocatedPaise).toBe("5000000"); // BigInt serialized as string in DB JSON
    });

    it("prevents double-tapped human confirmations and replays decision result", async () => {
      const confId = `conf-${Date.now()}`;
      const confirmKey = IdempotencyService.generateConfirmationKey(confId);

      let decisionCount = 0;
      const decideApproval = async () => {
        decisionCount++;
        return {
          confirmationId: confId,
          status: "APPROVED",
          decidedAt: "2026-11-13T12:00:00Z",
        };
      };

      // First tap
      const tap1 = await IdempotencyService.execute(
        {
          idempotencyKey: confirmKey,
          requestPath: "/api/confirmations/decide",
          requestParams: { decision: "APPROVE", note: "Approved by Dean" },
        },
        decideApproval,
      );

      expect(decisionCount).toBe(1);
      expect(tap1.isCached).toBe(false);
      expect(tap1.result.status).toBe("APPROVED");

      // Second tap (immediate double-click by user)
      const tap2 = await IdempotencyService.execute(
        {
          idempotencyKey: confirmKey,
          requestPath: "/api/confirmations/decide",
          requestParams: { decision: "APPROVE", note: "Approved by Dean" },
        },
        decideApproval,
      );

      expect(decisionCount).toBe(1); // Not incremented!
      expect(tap2.isCached).toBe(true);
      expect(tap2.result.status).toBe("APPROVED");
    });

    it("detects and rejects concurrent executions while an operation is in-flight", async () => {
      const concurrentKey = `concurrent-${Date.now()}`;

      // 1. Manually acquire lock (simulating an in-flight operation)
      const lock = await IdempotencyService.acquireLock({
        idempotencyKey: concurrentKey,
        requestPath: "test/concurrent",
      });
      expect(lock.status).toBe("ACQUIRED");

      // 2. Second call with same key while first is unresolved throws ConcurrentExecutionError
      await expect(
        IdempotencyService.acquireLock({
          idempotencyKey: concurrentKey,
          requestPath: "test/concurrent",
        }),
      ).rejects.toThrow(ConcurrentExecutionError);

      // Clean up lock
      await IdempotencyService.releaseLock(concurrentKey);
    });

    it("throws IdempotencyConflictError when the same key is reused with conflicting parameters", async () => {
      const conflictKey = `conflict-${Date.now()}`;

      await IdempotencyService.execute(
        {
          idempotencyKey: conflictKey,
          requestPath: "test/params",
          requestParams: { eventId: "evt-1" },
          validateParams: true,
        },
        async () => ({ success: true }),
      );

      // Attempt second execution with different requestParams
      await expect(
        IdempotencyService.execute(
          {
            idempotencyKey: conflictKey,
            requestPath: "test/params",
            requestParams: { eventId: "evt-DIFFERENT" },
            validateParams: true,
          },
          async () => ({ success: true }),
        ),
      ).rejects.toThrow(IdempotencyConflictError);
    });

    it("releases lock on failure so the operation can be retried cleanly", async () => {
      const failKey = `retry-${Date.now()}`;
      let callCount = 0;

      const failingFn = async () => {
        callCount++;
        if (callCount === 1) {
          throw new Error("Temporary network glitch");
        }
        return { recovered: true };
      };

      // First attempt fails
      await expect(
        IdempotencyService.execute(
          {
            idempotencyKey: failKey,
            requestPath: "test/retry",
          },
          failingFn,
        ),
      ).rejects.toThrow("Temporary network glitch");

      // Verify lock was released and not blocking
      const stored = await IdempotencyService.get(failKey);
      expect(stored).toBeNull();

      // Second attempt succeeds
      const result = await IdempotencyService.execute(
        {
          idempotencyKey: failKey,
          requestPath: "test/retry",
        },
        failingFn,
      );

      expect(callCount).toBe(2);
      expect(result.result.recovered).toBe(true);
      expect(result.isCached).toBe(false);
    });

    it("cleans up expired idempotency keys", async () => {
      const expiredKey = `expired-${Date.now()}`;

      // Insert an expired record directly
      await prisma.idempotencyKey.create({
        data: {
          idempotencyKey: expiredKey,
          requestPath: "test/expired",
          responseStatus: 200,
          responseBody: { old: true },
          expiresAt: new Date(Date.now() - 10000), // 10 seconds ago
        },
      });

      const cleanedCount = await IdempotencyService.cleanupExpired();
      expect(cleanedCount).toBeGreaterThanOrEqual(1);

      const found = await IdempotencyService.get(expiredKey);
      expect(found).toBeNull();
    });

    it("handles HTTP Idempotency-Key header via httpMiddleware", async () => {
      const middleware = IdempotencyService.httpMiddleware();
      const clientKey = `client-req-${Date.now()}`;

      // First request
      const req1: any = {
        headers: { "idempotency-key": clientKey },
        baseUrl: "/api",
        path: "/events",
        query: {},
        body: { title: "Workshop" },
      };

      let sentBody: any;
      let sentStatus = 200;
      const headersMap = new Map<string, string>();
      const listeners = new Map<string, () => void>();

      const res1: any = {
        statusCode: 200,
        status(code: number) {
          sentStatus = code;
          return res1;
        },
        setHeader(name: string, val: string) {
          headersMap.set(name, val);
        },
        json(data: any) {
          sentBody = data;
          return res1;
        },
        on(event: string, fn: () => void) {
          listeners.set(event, fn);
        },
      };

      let nextCalled1 = false;
      await middleware(req1, res1, () => {
        nextCalled1 = true;
      });

      expect(nextCalled1).toBe(true);

      // Simulate route handler sending JSON response
      res1.json({ eventId: "evt-new-123", status: "CREATED" });
      expect(sentBody).toEqual({ eventId: "evt-new-123", status: "CREATED" });

      // Poll until committed in DB
      const httpKey = IdempotencyService.generateHttpKey(clientKey);
      let committed = false;
      for (let i = 0; i < 20; i++) {
        const record = await IdempotencyService.get(httpKey);
        if (record && record.responseStatus !== null) {
          committed = true;
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      expect(committed).toBe(true);

      // Second request with same Idempotency-Key
      const req2: any = {
        headers: { "idempotency-key": clientKey },
        baseUrl: "/api",
        path: "/events",
        query: {},
        body: { title: "Workshop" },
      };

      let replayedBody: any;
      let replayedStatus = 0;
      const res2Headers = new Map<string, string>();

      const res2: any = {
        status(code: number) {
          replayedStatus = code;
          return res2;
        },
        setHeader(name: string, val: string) {
          res2Headers.set(name, val);
        },
        json(data: any) {
          replayedBody = data;
          return res2;
        },
        on: vi.fn(),
      };

      let nextCalled2 = false;
      await middleware(req2, res2, () => {
        nextCalled2 = true;
      });

      // next() should NOT be called on cache hit; response returned directly!
      expect(nextCalled2).toBe(false);
      expect(res2Headers.get("Idempotent-Replay")).toBe("true");
      expect(replayedStatus).toBe(200);
      expect(replayedBody).toEqual({ eventId: "evt-new-123", status: "CREATED" });
    });
  });
});
