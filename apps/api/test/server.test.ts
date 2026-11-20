import { describe, it, expect } from "vitest";
import request from "supertest";
import { z, ZodError } from "zod";
import express from "express";
import {
  app,
  createServer,
  logger,
  correlationIdMiddleware,
  corsMiddleware,
  cookieMiddleware,
  resolveCookieSecret,
  assertRestrictedRuntimeDatabaseRole,
  globalErrorHandler,
} from "../src/server";
import { IdentityResolver } from "../src/core/identity.resolver";
import { PolicyDenialError, PolicyDenialCode } from "../src/core/policy-engine";
import { InvalidStateTransitionError } from "../src/core/state-machines";
import {
  ConfirmationExpiredError,
  ConfirmationNotFoundError,
  ConfirmationAlreadyDecidedError,
  ConfirmationPayloadTamperedError,
} from "../src/core/confirmation.service";
import { IdempotencyConflictError } from "../src/core/idempotency.service";
import {
  ToolNotFoundError,
  ToolInputValidationError,
  ToolConfirmationRequiredError,
} from "../src/core/tool-registry";
import { ConfirmationStatus, RiskTier } from "@eventflow/db";

describe("Express Server Bootstrap & Global Middleware Tests (Prompt 19)", () => {
  // =============================================================
  // PART 1: SERVER BOOTSTRAP & BASELINE
  // =============================================================

  describe("Part 1: Server Bootstrap & Factory", () => {
    it("initializes and exports configured express app and logger", () => {
      expect(app).toBeDefined();
      expect(typeof app.listen).toBe("function");
      expect(logger).toBeDefined();
      expect(typeof logger.info).toBe("function");
      expect(typeof logger.error).toBe("function");
    });

    it("createServer factory produces independent Express instances", () => {
      const server1 = createServer();
      const server2 = createServer();
      expect(server1).not.toBe(server2);
    });
  });

  describe("production database role guard", () => {
    it("rejects a runtime role that could bypass RLS", async () => {
      await expect(
        assertRestrictedRuntimeDatabaseRole(async () => [
          { roleName: "postgres", isSuperuser: true, canBypassRls: true },
        ]),
      ).rejects.toThrow(/BYPASSRLS/);
    });

    it("accepts a restricted non-bypass runtime role", async () => {
      await expect(
        assertRestrictedRuntimeDatabaseRole(async () => [
          { roleName: "eventflow_runtime", isSuperuser: false, canBypassRls: false },
        ]),
      ).resolves.toBeUndefined();
    });
  });

  // =============================================================
  // PART 2: HEALTH & SYSTEM ENDPOINTS
  // =============================================================

  describe("Part 2: Health & System Endpoints", () => {
    it("GET /health returns 200 with service metadata, uptime, and memory usage", async () => {
      const res = await request(app).get("/health");

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.service).toBe("@eventflow/api");
      expect(res.body.timestamp).toBeDefined();
      expect(res.body.uptime).toBeDefined();
      expect(typeof res.body.uptimeSeconds).toBe("number");
      expect(res.body.memory).toBeDefined();
      expect(typeof res.body.memory.rssMb).toBe("number");
      expect(typeof res.body.memory.heapUsedMb).toBe("number");
    });

    it("GET /health/ready returns 200 and database connected status", async () => {
      const res = await request(app).get("/health/ready");

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ready");
      expect(res.body.database).toBe("connected");
      expect(res.body.timestamp).toBeDefined();
    });

    it("GET /api/v1/info returns 200 with API version and formatted example budget", async () => {
      const res = await request(app).get("/api/v1/info");

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("EventFlow API");
      expect(res.body.version).toBe("0.1.0");
      expect(res.body.exampleBudget).toContain("₹");
    });
  });

  // =============================================================
  // PART 3: REQUEST CORRELATION ID
  // =============================================================

  describe("Part 3: Request Correlation ID Middleware", () => {
    it("echoes incoming x-correlation-id header on response headers and logs", async () => {
      const customTraceId = "trace-custom-uuid-123456";

      const res = await request(app).get("/health").set("x-correlation-id", customTraceId);

      expect(res.status).toBe(200);
      expect(res.headers["x-correlation-id"]).toBe(customTraceId);
      expect(res.headers["x-request-id"]).toBe(customTraceId);
    });

    it("accepts incoming x-request-id when x-correlation-id is omitted", async () => {
      const customRequestId = "req-custom-789";

      const res = await request(app).get("/health").set("x-request-id", customRequestId);

      expect(res.status).toBe(200);
      expect(res.headers["x-correlation-id"]).toBe(customRequestId);
      expect(res.headers["x-request-id"]).toBe(customRequestId);
    });

    it("generates a new UUID correlation ID when no tracing header is provided", async () => {
      const res = await request(app).get("/health");

      expect(res.status).toBe(200);
      const generatedId = res.headers["x-correlation-id"];
      expect(generatedId).toBeDefined();
      expect(generatedId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(res.headers["x-request-id"]).toBe(generatedId);
    });
  });

  // =============================================================
  // PART 4: CORS HEADERS & PREFLIGHT
  // =============================================================

  describe("Part 4: CORS Middleware", () => {
    it("returns CORS headers permitting configured web origins and credentials", async () => {
      const res = await request(app).get("/health").set("Origin", "http://localhost:3000");

      expect(res.status).toBe(200);
      expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
    });

    it("handles OPTIONS preflight requests with allowed methods and headers", async () => {
      const res = await request(app)
        .options("/health")
        .set("Origin", "http://localhost:3000")
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "Content-Type,Authorization,Idempotency-Key");

      expect([200, 204]).toContain(res.status);
      expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
      expect(res.headers["access-control-allow-methods"]).toContain("POST");
      expect(res.headers["access-control-allow-headers"]).toContain("Idempotency-Key");
    });
  });

  // =============================================================
  // PART 5: COOKIE PARSING
  // =============================================================

  describe("Part 5: Cookie Parsing Middleware", () => {
    it("requires a configured strong cookie secret in production", () => {
      expect(() => resolveCookieSecret({ NODE_ENV: "production" })).toThrow(/COOKIE_SECRET/);
      expect(() =>
        resolveCookieSecret({ NODE_ENV: "production", SESSION_SECRET: "too-short" }),
      ).toThrow(/at least 32/);
      expect(
        resolveCookieSecret({
          NODE_ENV: "production",
          COOKIE_SECRET: "a-production-cookie-secret-with-32-chars",
        }),
      ).toBe("a-production-cookie-secret-with-32-chars");
    });

    it("parses cookies sent via Cookie header into req.cookies", async () => {
      // Create a test app with cookieMiddleware
      const testApp = express();
      testApp.use(cookieMiddleware);
      testApp.get("/test/cookie-inspect", (req, res) => {
        res.json({ cookies: req.cookies });
      });

      const res = await request(testApp)
        .get("/test/cookie-inspect")
        .set("Cookie", "sessionToken=token_abc123; userPref=dark");

      expect(res.status).toBe(200);
      expect(res.body.cookies).toEqual({
        sessionToken: "token_abc123",
        userPref: "dark",
      });
    });

    it("does not accept session tokens from query strings", async () => {
      const testApp = express();
      testApp.get("/protected", IdentityResolver.authMiddleware(), (_req, res) => {
        res.status(204).end();
      });

      const res = await request(testApp).get("/protected?token=leakable-session-token");

      expect(res.status).toBe(401);
    });
  });

  // =============================================================
  // PART 6: 404 NOT FOUND ROUTING
  // =============================================================

  describe("Part 6: 404 Not Found Handler", () => {
    it("returns clean structured 404 JSON for unknown routes with correlation ID", async () => {
      const res = await request(app)
        .get("/api/v1/unknown_non_existent_route")
        .set("x-correlation-id", "trace-404-check");

      expect(res.status).toBe(404);
      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe("NOT_FOUND");
      expect(res.body.error.message).toContain("GET /api/v1/unknown_non_existent_route");
      expect(res.body.error.correlationId).toBe("trace-404-check");
    });
  });

  // =============================================================
  // PART 7: GLOBAL ERROR HANDLING & DOMAIN ERROR FORMATTING
  // =============================================================

  describe("Part 7: Global Error Handling & Domain Error Formatting", () => {
    // Helper creating test server with specialized throwing routes
    function createErrorTestServer() {
      const server = express();
      server.use(correlationIdMiddleware);
      server.use(express.json());

      // 1. PolicyDenialError - Unauthenticated (401)
      server.get("/error/policy-unauth", () => {
        throw new PolicyDenialError({
          step: 1,
          stepName: "Principal Check",
          code: PolicyDenialCode.UNAUTHENTICATED,
          message: "No active session principal found",
        });
      });

      // 2. PolicyDenialError - Permission Denied (403)
      server.get("/error/policy-forbidden", () => {
        throw new PolicyDenialError({
          step: 3,
          stepName: "Permission Check",
          code: PolicyDenialCode.PERMISSION_DENIED,
          message: "Caller lacks 'event.create' permission",
          details: { held: ["event.view"], required: "event.create" },
        });
      });

      // 3. PolicyDenialError - Confirmation Required (428)
      server.get("/error/policy-confirmation-required", () => {
        throw new PolicyDenialError({
          step: 6,
          stepName: "Risk Tier Classification",
          code: PolicyDenialCode.CONFIRMATION_REQUIRED,
          message: "Tier T2 action requires human confirmation",
          details: { action: "venue.book", riskTier: "T2" },
        });
      });

      // 4. InvalidStateTransitionError (422)
      server.get("/error/state-transition", () => {
        throw new InvalidStateTransitionError("EventStatus", "DRAFT", "PUBLISHED", [
          "PROPOSED",
          "CANCELLED",
        ]);
      });

      // 5. ConfirmationExpiredError (410)
      server.get("/error/confirmation-expired", () => {
        throw new ConfirmationExpiredError("conf-uuid-1", new Date("2026-11-13T10:00:00Z"));
      });

      // 6. ConfirmationNotFoundError (404)
      server.get("/error/confirmation-not-found", () => {
        throw new ConfirmationNotFoundError("conf-token-missing");
      });

      // 7. ConfirmationAlreadyDecidedError (409)
      server.get("/error/confirmation-already-decided", () => {
        throw new ConfirmationAlreadyDecidedError("conf-uuid-1", ConfirmationStatus.CONFIRMED);
      });

      // 8. ConfirmationPayloadTamperedError (400)
      server.get("/error/confirmation-tampered", () => {
        throw new ConfirmationPayloadTamperedError("conf-uuid-1", "hashA", "hashB");
      });

      // 9. IdempotencyConflictError (409)
      server.get("/error/idempotency-conflict", () => {
        throw new IdempotencyConflictError("tool:run-1:step-1:reserve");
      });

      // 10. ToolNotFoundError (404)
      server.get("/error/tool-not-found", () => {
        throw new ToolNotFoundError("missing_magic_tool");
      });

      // 11. ToolInputValidationError (400)
      server.get("/error/tool-input-validation", () => {
        const dummySchema = z.object({ title: z.string().min(5) });
        const result = dummySchema.safeParse({ title: "abc" });
        if (!result.success) {
          throw new ToolInputValidationError("test_tool", result.error);
        }
      });

      // 12. ToolConfirmationRequiredError (428)
      server.get("/error/tool-confirmation-required", () => {
        throw new ToolConfirmationRequiredError(
          "venues_reserve",
          RiskTier.T2,
          "token-xyz-123",
          "conf-id-456",
        );
      });

      // 13. ZodError (400)
      server.get("/error/zod-validation", () => {
        const schema = z.object({ email: z.string().email() });
        schema.parse({ email: "invalid-email" });
      });

      // 14. Generic Unexpected Error (500)
      server.get("/error/unexpected", () => {
        throw new Error("Database connection dropped unexpectedly");
      });

      // Global error handler
      server.use(globalErrorHandler);

      return server;
    }

    it("formats PolicyDenialError (UNAUTHENTICATED) as 401 Unauthorized", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer)
        .get("/error/policy-unauth")
        .set("x-correlation-id", "corr-unauth");

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("POLICY_DENIAL");
      expect(res.body.error.denialCode).toBe("UNAUTHENTICATED");
      expect(res.body.error.step).toBe(1);
      expect(res.body.error.correlationId).toBe("corr-unauth");
    });

    it("formats PolicyDenialError (PERMISSION_DENIED) as 403 Forbidden", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer)
        .get("/error/policy-forbidden")
        .set("x-correlation-id", "corr-forbidden");

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("POLICY_DENIAL");
      expect(res.body.error.denialCode).toBe("PERMISSION_DENIED");
      expect(res.body.error.step).toBe(3);
      expect(res.body.error.details.required).toBe("event.create");
      expect(res.body.error.correlationId).toBe("corr-forbidden");
    });

    it("formats PolicyDenialError (CONFIRMATION_REQUIRED) as 428 Precondition Required", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/policy-confirmation-required");

      expect(res.status).toBe(428);
      expect(res.body.error.code).toBe("POLICY_DENIAL");
      expect(res.body.error.denialCode).toBe("CONFIRMATION_REQUIRED");
      expect(res.body.error.step).toBe(6);
    });

    it("formats InvalidStateTransitionError as 422 Unprocessable Entity with allowed transitions", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/state-transition");

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("INVALID_STATE_TRANSITION");
      expect(res.body.error.entity).toBe("EventStatus");
      expect(res.body.error.from).toBe("DRAFT");
      expect(res.body.error.to).toBe("PUBLISHED");
      expect(res.body.error.allowedTransitions).toEqual(["PROPOSED", "CANCELLED"]);
    });

    it("formats ConfirmationExpiredError as 410 Gone", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/confirmation-expired");

      expect(res.status).toBe(410);
      expect(res.body.error.code).toBe("CONFIRMATION_EXPIRED");
      expect(res.body.error.message).toContain("expired");
    });

    it("formats ConfirmationNotFoundError as 404 Not Found", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/confirmation-not-found");

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("CONFIRMATION_NOT_FOUND");
    });

    it("formats ConfirmationAlreadyDecidedError as 409 Conflict", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/confirmation-already-decided");

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("CONFIRMATION_ALREADY_DECIDED");
    });

    it("formats ConfirmationPayloadTamperedError as 400 Bad Request", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/confirmation-tampered");

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("CONFIRMATION_PAYLOAD_TAMPERED");
    });

    it("formats IdempotencyConflictError as 409 Conflict with idempotencyKey", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/idempotency-conflict");

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("IDEMPOTENCY_CONFLICT");
      expect(res.body.error.idempotencyKey).toBe("tool:run-1:step-1:reserve");
    });

    it("formats ToolNotFoundError as 404 Not Found", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/tool-not-found");

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("TOOL_NOT_FOUND");
    });

    it("formats ToolInputValidationError as 400 Bad Request with field details", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/tool-input-validation");

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("TOOL_INPUT_VALIDATION_ERROR");
      expect(res.body.error.details).toBeDefined();
    });

    it("formats ToolConfirmationRequiredError as 428 Precondition Required", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/tool-confirmation-required");

      expect(res.status).toBe(428);
      expect(res.body.error.code).toBe("CONFIRMATION_REQUIRED");
      expect(res.body.error.details.toolName).toBe("venues_reserve");
      expect(res.body.error.details.riskTier).toBe(RiskTier.T2);
      expect(res.body.error.details.confirmationToken).toBe("token-xyz-123");
    });

    it("formats standard ZodError as 400 Bad Request with validation issues", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer).get("/error/zod-validation");

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(res.body.error.issues).toBeDefined();
    });

    it("formats express body parsing syntax error as 400 INVALID_JSON_BODY", async () => {
      const res = await request(app)
        .post("/api/v1/info")
        .set("Content-Type", "application/json")
        .send("{ broken json syntax: ");

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("INVALID_JSON_BODY");
      expect(res.body.error.message).toContain("Malformed JSON payload");
    });

    it("formats unexpected errors as 500 INTERNAL_SERVER_ERROR preserving correlation ID", async () => {
      const testServer = createErrorTestServer();
      const res = await request(testServer)
        .get("/error/unexpected")
        .set("x-correlation-id", "corr-500-trace");

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe("INTERNAL_SERVER_ERROR");
      expect(res.body.error.correlationId).toBe("corr-500-trace");
    });
  });
});
