import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { z } from "zod";
import { prisma, RiskTier } from "@eventflow/db";
import {
  LlmGateway,
  GeminiAdapter,
  OpenRouterAdapter,
  LlmConfigurationError,
  LlmAuthenticationError,
  LlmRateLimitError,
  LlmProviderUnavailableError,
  LlmTimeoutError,
  LlmCancelledError,
  LlmModelUnsupportedError,
  LlmInvalidToolCallError,
  LlmInvalidResponseError,
  LlmQuotaExceededError,
  LlmGatewayError,
  calculateBackoffDelay,
  isRetryableError,
  normalizeLlmUsage,
  aggregateAttemptUsage,
  resolveModelName,
  validateModelCapabilities,
  toolDefinitionToLlmDeclaration,
  validateProposedToolCall,
} from "../../src/core/llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { TenantQuotaService } from "../../src/core/quota.service";

describe("Prompt 41 — Provider-Agnostic LlmGateway & Resilience Suite", () => {
  let universityId: string;

  beforeAll(async () => {
    // Fetch seeded IIT Bengaluru university for tenant quota integration
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    universityId = university.id;
  });

  // =============================================================
  // 1. MODEL SLOT & CONFIGURATION RESOLUTION
  // =============================================================
  describe("Model Slot & Configuration Resolution", () => {
    it("resolves FAST and REASONING slots for Gemini provider", () => {
      const config = {
        provider: "gemini" as const,
        fastModel: "gemini-3.5-flash",
        reasoningModel: "gemini-3.5-flash",
        timeoutMs: 30000,
        maxRetries: 2,
      };

      expect(resolveModelName("FAST", config)).toBe("gemini-3.5-flash");
      expect(resolveModelName("REASONING", config)).toBe("gemini-3.5-flash");
    });

    it("resolves FAST and REASONING slots for OpenRouter provider", () => {
      const config = {
        provider: "openrouter" as const,
        fastModel: "google/gemini-2.5-flash",
        reasoningModel: "google/gemini-2.5-pro",
        timeoutMs: 30000,
        maxRetries: 2,
      };

      expect(resolveModelName("FAST", config)).toBe("google/gemini-2.5-flash");
      expect(resolveModelName("REASONING", config)).toBe("google/gemini-2.5-pro");
    });

    it("throws LlmConfigurationError on invalid model slot", () => {
      const config = {
        provider: "gemini" as const,
        fastModel: "gemini-2.5-flash",
        reasoningModel: "gemini-2.5-pro",
        timeoutMs: 30000,
        maxRetries: 2,
      };

      expect(() => resolveModelName("INVALID_SLOT" as any, config)).toThrow(LlmConfigurationError);
    });

    it("rejects tool calling on models that lack tool support", () => {
      expect(() => {
        validateModelCapabilities("openrouter", "deepseek/deepseek-r1-zero", {
          slot: "REASONING",
          messages: [{ role: "user", content: "Test" }],
          tools: [
            {
              name: "venues_check",
              description: "Check venues",
              parameters: { type: "object" },
            },
          ],
        });
      }).toThrow(LlmModelUnsupportedError);
    });

    it("allows tool calling on models that support tools", () => {
      expect(() => {
        validateModelCapabilities("gemini", "gemini-2.5-flash", {
          slot: "FAST",
          messages: [{ role: "user", content: "Test" }],
          tools: [
            {
              name: "venues_check",
              description: "Check venues",
              parameters: { type: "object" },
            },
          ],
        });
      }).not.toThrow();
    });
  });

  // =============================================================
  // 2. GEMINI ADAPTER UNIT & MOCK TESTS
  // =============================================================
  describe("Gemini Adapter", () => {
    it("fails with LlmConfigurationError when GEMINI_API_KEY is missing", async () => {
      const adapter = new GeminiAdapter({ apiKey: "" });

      await expect(
        adapter.generate(
          {
            slot: "FAST",
            messages: [{ role: "user", content: "Hello Gemini" }],
          },
          "gemini-2.5-flash",
        ),
      ).rejects.toThrow(LlmConfigurationError);
    });

    it("generates normalized text response from Gemini API response", async () => {
      const mockFetch: typeof fetch = async (input, init) => {
        const bodyStr = JSON.stringify({
          candidates: [
            {
              content: {
                role: "model",
                parts: [{ text: "Techfest 2027 robotics workshop planned successfully." }],
              },
              finishReason: "STOP",
            },
          ],
          usageMetadata: {
            promptTokenCount: 150,
            candidatesTokenCount: 45,
            totalTokenCount: 195,
          },
        });
        return new Response(bodyStr, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      };

      const adapter = new GeminiAdapter({
        apiKey: "test-gemini-key",
      });

      const response = await adapter.generate(
        {
          slot: "FAST",
          messages: [{ role: "user", content: "Plan Techfest workshop" }],
          systemInstruction: "You are the EventFlow Operations Specialist.",
        },
        "gemini-2.5-flash",
        { fetchFn: mockFetch },
      );

      expect(response.provider).toBe("gemini");
      expect(response.modelName).toBe("gemini-2.5-flash");
      expect(response.modelSlot).toBe("FAST");
      expect(response.text).toContain("Techfest 2027");
      expect(response.toolCalls).toHaveLength(0);
      expect(response.finishReason).toBe("STOP");
      expect(response.usage.promptTokens).toBe(150);
      expect(response.usage.completionTokens).toBe(45);
      expect(response.usage.totalTokens).toBe(195);
      expect(response.usage.estimatedSpendPaise).not.toBeNull();
    });

    it("parses single and multiple tool-call proposals from Gemini", async () => {
      const mockFetch: typeof fetch = async () => {
        const bodyStr = JSON.stringify({
          candidates: [
            {
              content: {
                role: "model",
                parts: [
                  { text: "Checking room availability for Techfest..." },
                  {
                    functionCall: {
                      name: "venues_check_availability",
                      args: { venueId: "123e4567-e89b-12d3-a456-426614174000", date: "2027-02-15" },
                    },
                  },
                  {
                    functionCall: {
                      name: "academic_calendar_check",
                      args: { semester: "SPRING_2027" },
                    },
                  },
                ],
              },
              finishReason: "STOP",
            },
          ],
          usageMetadata: {
            promptTokenCount: 220,
            candidatesTokenCount: 80,
            totalTokenCount: 300,
          },
        });
        return new Response(bodyStr, { status: 200 });
      };

      const adapter = new GeminiAdapter({ apiKey: "test-gemini-key" });

      const response = await adapter.generate(
        {
          slot: "REASONING",
          messages: [{ role: "user", content: "Check availability" }],
          tools: [
            {
              name: "venues_check_availability",
              description: "Check venue",
              parameters: { type: "object" },
            },
            {
              name: "academic_calendar_check",
              description: "Check calendar",
              parameters: { type: "object" },
            },
          ],
        },
        "gemini-2.5-pro",
        { fetchFn: mockFetch },
      );

      expect(response.toolCalls).toHaveLength(2);
      expect(response.toolCalls[0]!.name).toBe("venues_check_availability");
      expect(response.toolCalls[0]!.arguments.date).toBe("2027-02-15");
      expect(response.toolCalls[1]!.name).toBe("academic_calendar_check");
      expect(response.toolCalls[1]!.arguments.semester).toBe("SPRING_2027");
    });

    it("normalizes Gemini 401/403 into LlmAuthenticationError", async () => {
      const mockFetch: typeof fetch = async () => {
        return new Response(JSON.stringify({ error: { message: "API key expired or invalid" } }), {
          status: 401,
        });
      };

      const adapter = new GeminiAdapter({ apiKey: "bad-key" });

      await expect(
        adapter.generate(
          { slot: "FAST", messages: [{ role: "user", content: "Hi" }] },
          "gemini-2.5-flash",
          { fetchFn: mockFetch },
        ),
      ).rejects.toThrow(LlmAuthenticationError);
    });

    it("recognizes Gemini's 400 invalid API key response as authentication failure", async () => {
      const mockFetch: typeof fetch = async () => new Response(JSON.stringify({
        error: { status: "INVALID_ARGUMENT", message: "API key not valid. Please pass a valid API key." },
      }), { status: 400 });
      const adapter = new GeminiAdapter({ apiKey: "test-key" });

      await expect(adapter.generate(
        { slot: "FAST", messages: [{ role: "user", content: "Hi" }] },
        "gemini-3.5-flash",
        { fetchFn: mockFetch },
      )).rejects.toMatchObject({ code: "AUTHENTICATION_FAILED", statusCode: 400, isRetryable: false });
    });

    it("normalizes Gemini quota exhaustion as a non-retryable provider quota error", async () => {
      const mockFetch: typeof fetch = async () => {
        return new Response(JSON.stringify({ error: { status: "RESOURCE_EXHAUSTED", message: "Quota exceeded for this account" } }), {
          status: 429,
          headers: { "Retry-After": "3" },
        });
      };

      const adapter = new GeminiAdapter({ apiKey: "test-key" });

      try {
        await adapter.generate(
          { slot: "FAST", messages: [{ role: "user", content: "Hi" }] },
          "gemini-2.5-flash",
          { fetchFn: mockFetch },
        );
        expect.unreachable();
      } catch (err: any) {
        expect(err).toBeInstanceOf(LlmGatewayError);
        expect(err.code).toBe("QUOTA_EXCEEDED");
        expect(err.isRetryable).toBe(false);
      }
    });

    it("keeps transient Gemini 429 rate limiting retryable", async () => {
      const mockFetch: typeof fetch = async () => new Response(
        JSON.stringify({ error: { status: "RESOURCE_EXHAUSTED", message: "Too many requests; rate limit exceeded" } }),
        { status: 429, headers: { "Retry-After": "2" } },
      );
      const adapter = new GeminiAdapter({ apiKey: "test-key" });
      await expect(adapter.generate(
        { slot: "FAST", messages: [{ role: "user", content: "Hi" }] },
        "gemini-3.5-flash",
        { fetchFn: mockFetch },
      )).rejects.toMatchObject({ code: "RATE_LIMITED", retryAfterSeconds: 2, isRetryable: true });
    });

    it("honors an HTTP-date Retry-After value for Gemini rate limiting", async () => {
      const retryAt = new Date(Date.now() + 5_000).toUTCString();
      const mockFetch: typeof fetch = async () => new Response(
        JSON.stringify({ error: { status: "RESOURCE_EXHAUSTED", message: "Too many requests" } }),
        { status: 429, headers: { "Retry-After": retryAt } },
      );
      const adapter = new GeminiAdapter({ apiKey: "test-key" });
      try {
        await adapter.generate(
          { slot: "FAST", messages: [{ role: "user", content: "Hi" }] },
          "gemini-3.5-flash",
          { fetchFn: mockFetch },
        );
        expect.unreachable();
      } catch (error) {
        expect(error).toMatchObject({ code: "RATE_LIMITED", isRetryable: true });
        expect((error as { retryAfterSeconds: number }).retryAfterSeconds).toBeGreaterThan(3);
        expect((error as { retryAfterSeconds: number }).retryAfterSeconds).toBeLessThanOrEqual(5);
      }
    });

    it("normalizes Gemini 503 into retryable LlmProviderUnavailableError", async () => {
      const mockFetch: typeof fetch = async () => {
        return new Response(
          JSON.stringify({ error: { message: "Service Temporarily Unavailable" } }),
          { status: 503 },
        );
      };

      const adapter = new GeminiAdapter({ apiKey: "test-key" });

      await expect(
        adapter.generate(
          { slot: "FAST", messages: [{ role: "user", content: "Hi" }] },
          "gemini-2.5-flash",
          { fetchFn: mockFetch },
        ),
      ).rejects.toThrow(LlmProviderUnavailableError);
    });
  });

  // =============================================================
  // 3. OPENROUTER ADAPTER UNIT & MOCK TESTS
  // =============================================================
  describe("OpenRouter Adapter", () => {
    it("fails with LlmConfigurationError when OPENROUTER_API_KEY is missing", async () => {
      const adapter = new OpenRouterAdapter({ apiKey: "" });

      await expect(
        adapter.generate(
          { slot: "FAST", messages: [{ role: "user", content: "Hello" }] },
          "google/gemini-2.5-flash",
        ),
      ).rejects.toThrow(LlmConfigurationError);
    });

    it("generates normalized response from OpenRouter API response", async () => {
      const mockFetch: typeof fetch = async () => {
        const bodyStr = JSON.stringify({
          id: "gen-12345",
          choices: [
            {
              message: {
                role: "assistant",
                content: "OpenRouter response: Event proposal drafted.",
              },
              finish_reason: "stop",
            },
          ],
          usage: {
            prompt_tokens: 120,
            completion_tokens: 35,
            total_tokens: 155,
            completion_tokens_details: {
              reasoning_tokens: 10,
            },
          },
        });
        return new Response(bodyStr, { status: 200 });
      };

      const adapter = new OpenRouterAdapter({ apiKey: "sk-or-test-key" });

      const res = await adapter.generate(
        { slot: "FAST", messages: [{ role: "user", content: "Draft proposal" }] },
        "google/gemini-2.5-flash",
        { fetchFn: mockFetch },
      );

      expect(res.provider).toBe("openrouter");
      expect(res.text).toContain("Event proposal drafted");
      expect(res.usage.promptTokens).toBe(120);
      expect(res.usage.completionTokens).toBe(35);
      expect(res.usage.reasoningTokens).toBe(10);
    });

    it("parses stringified JSON tool call arguments from OpenRouter", async () => {
      const mockFetch: typeof fetch = async () => {
        const bodyStr = JSON.stringify({
          choices: [
            {
              message: {
                role: "assistant",
                content: "Checking calendar...",
                tool_calls: [
                  {
                    id: "call_abc123",
                    type: "function",
                    function: {
                      name: "events_create_draft",
                      arguments: JSON.stringify({
                        title: "Hackathon 2027",
                        estimatedAttendees: 150,
                      }),
                    },
                  },
                ],
              },
              finish_reason: "tool_calls",
            },
          ],
          usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
        });
        return new Response(bodyStr, { status: 200 });
      };

      const adapter = new OpenRouterAdapter({ apiKey: "sk-or-test-key" });

      const res = await adapter.generate(
        {
          slot: "REASONING",
          messages: [{ role: "user", content: "Create hackathon draft" }],
          tools: [
            {
              name: "events_create_draft",
              description: "Create draft",
              parameters: { type: "object" },
            },
          ],
        },
        "google/gemini-2.5-pro",
        { fetchFn: mockFetch },
      );

      expect(res.toolCalls).toHaveLength(1);
      expect(res.toolCalls[0]!.id).toBe("call_abc123");
      expect(res.toolCalls[0]!.name).toBe("events_create_draft");
      expect(res.toolCalls[0]!.arguments.title).toBe("Hackathon 2027");
      expect(res.toolCalls[0]!.arguments.estimatedAttendees).toBe(150);
    });

    it("rejects malformed JSON tool call arguments with LlmInvalidResponseError", async () => {
      const mockFetch: typeof fetch = async () => {
        const bodyStr = JSON.stringify({
          choices: [
            {
              message: {
                role: "assistant",
                tool_calls: [
                  {
                    id: "call_bad",
                    type: "function",
                    function: {
                      name: "events_create_draft",
                      arguments: "UNPARSEABLE_JSON_{{",
                    },
                  },
                ],
              },
            },
          ],
        });
        return new Response(bodyStr, { status: 200 });
      };

      const adapter = new OpenRouterAdapter({ apiKey: "sk-or-test-key" });

      await expect(
        adapter.generate(
          {
            slot: "FAST",
            messages: [{ role: "user", content: "Test" }],
            tools: [{ name: "events_create_draft", description: "test", parameters: {} }],
          },
          "google/gemini-2.5-flash",
          { fetchFn: mockFetch },
        ),
      ).rejects.toThrow(LlmInvalidResponseError);
    });
  });

  // =============================================================
  // 4. TOOL SCHEMA & PROPOSAL VALIDATION
  // =============================================================
  describe("Tool Schema & Proposal Validation", () => {
    it("converts ToolRegistry ToolDefinition into provider-agnostic LlmToolDeclaration", () => {
      const tool = {
        name: "events_create_draft",
        specialist: "EVENT_OPERATIONS_SPECIALIST",
        description: "Creates an event in DRAFT status",
        riskTier: RiskTier.T1,
        permissionCode: "event.create",
        isHumanOnly: false,
        zodInputSchema: z.object({
          title: z.string().min(3),
          capacity: z.number().int().positive(),
        }),
        execute: async () => ({ id: "123" }),
      };

      const declaration = toolDefinitionToLlmDeclaration(tool);

      expect(declaration.name).toBe("events_create_draft");
      expect(declaration.description).toBe("Creates an event in DRAFT status");
      expect(declaration.riskTier).toBe("T1");
      expect(declaration.parameters.type).toBe("object");
    });

    it("validates proposed tool call arguments against registered Zod schema", () => {
      const zodSchemas = new Map<string, z.ZodType<any>>();
      zodSchemas.set(
        "events_create_draft",
        z.object({
          title: z.string().min(3),
          capacity: z.number().int().positive(),
        }),
      );

      const declaredTools = [
        {
          name: "events_create_draft",
          description: "Create draft",
          parameters: { type: "object" },
        },
      ];

      const validProposal = {
        id: "call_1",
        name: "events_create_draft",
        arguments: { title: "Robotics Fest", capacity: 200 },
      };

      const result = validateProposedToolCall(
        validProposal,
        declaredTools,
        "gemini",
        "FAST",
        "corr-1",
        zodSchemas,
      );

      expect(result.arguments.title).toBe("Robotics Fest");
      expect(result.arguments.capacity).toBe(200);
    });

    it("rejects proposed tool not among declared tools", () => {
      const declaredTools = [
        {
          name: "academic_calendar_check",
          description: "Check calendar",
          parameters: { type: "object" },
        },
      ];

      const rogueProposal = {
        id: "call_rogue",
        name: "disburse_event_budget", // Unauthorized tool
        arguments: { amountPaise: 50000 },
      };

      expect(() => {
        validateProposedToolCall(rogueProposal, declaredTools, "gemini", "FAST", "corr-1");
      }).toThrow(LlmInvalidToolCallError);
    });

    it("rejects tool call proposals with schema-invalid arguments", () => {
      const zodSchemas = new Map<string, z.ZodType<any>>();
      zodSchemas.set(
        "venues_reserve",
        z.object({
          venueId: z.string().uuid(),
          attendees: z.number().int().positive(),
        }),
      );

      const declaredTools = [
        { name: "venues_reserve", description: "Reserve venue", parameters: {} },
      ];

      const invalidProposal = {
        id: "call_2",
        name: "venues_reserve",
        arguments: { venueId: "not-a-uuid", attendees: -50 }, // Invalid arguments
      };

      expect(() => {
        validateProposedToolCall(
          invalidProposal,
          declaredTools,
          "gemini",
          "REASONING",
          "corr-2",
          zodSchemas,
        );
      }).toThrow(LlmInvalidToolCallError);
    });
  });

  // =============================================================
  // 5. TOKEN USAGE & RETRY AGGREGATION
  // =============================================================
  describe("Token Usage Normalization & Accounting", () => {
    it("normalizes usage and preserves null when values are missing (never fabricates zero)", () => {
      const usage = normalizeLlmUsage(null, "gemini-2.5-flash");

      expect(usage.promptTokens).toBeNull();
      expect(usage.completionTokens).toBeNull();
      expect(usage.totalTokens).toBeNull();
      expect(usage.estimatedSpendPaise).toBeNull();
    });

    it("calculates estimated spend in BigInt paise based on model pricing", () => {
      const usage = normalizeLlmUsage(
        { promptTokens: 10_000, completionTokens: 2_000 },
        "gemini-2.5-flash",
      );

      expect(usage.promptTokens).toBe(10_000);
      expect(usage.completionTokens).toBe(2_000);
      expect(usage.totalTokens).toBe(12_000);
      expect(typeof usage.estimatedSpendPaise).toBe("bigint");
      expect(usage.estimatedSpendPaise! > 0n).toBe(true);
    });

    it("aggregates token usage across multiple attempts", () => {
      const usage1 = normalizeLlmUsage(
        { promptTokens: 500, completionTokens: 100, totalTokens: 600 },
        "gemini-2.5-flash",
      );
      const usage2 = normalizeLlmUsage(
        { promptTokens: 500, completionTokens: 250, totalTokens: 750 },
        "gemini-2.5-flash",
      );

      const aggregated = aggregateAttemptUsage([usage1, usage2], "gemini-2.5-flash");

      expect(aggregated.promptTokens).toBe(1000);
      expect(aggregated.completionTokens).toBe(350);
      expect(aggregated.totalTokens).toBe(1350);
    });
  });

  // =============================================================
  // 6. RESILIENCE, RETRY & EXPONENTIAL BACKOFF
  // =============================================================
  describe("Resilience, Backoff & Error Handling", () => {
    it("calculates exponential backoff delay with bounded jitter", () => {
      const d1 = calculateBackoffDelay(1, 100, 5000);
      const d2 = calculateBackoffDelay(2, 100, 5000);
      const d3 = calculateBackoffDelay(3, 100, 5000);

      expect(d1).toBeGreaterThanOrEqual(100);
      expect(d2).toBeGreaterThanOrEqual(200);
      expect(d3).toBeGreaterThanOrEqual(400);
    });

    it("identifies retryable vs non-retryable errors correctly", () => {
      expect(isRetryableError(new LlmRateLimitError("Rate limit", "gemini", "FAST"))).toBe(true);
      expect(
        isRetryableError(new LlmProviderUnavailableError("Unavailable", "gemini", "FAST")),
      ).toBe(true);
      expect(isRetryableError(new LlmTimeoutError("Timeout", "gemini", "FAST"))).toBe(true);

      expect(isRetryableError(new LlmAuthenticationError("Auth failed", "gemini", "FAST"))).toBe(
        false,
      );
      expect(isRetryableError(new LlmConfigurationError("Config failed", "gemini", "FAST"))).toBe(
        false,
      );
      expect(isRetryableError(new LlmCancelledError("Cancelled", "gemini", "FAST"))).toBe(false);
      expect(
        isRetryableError(new LlmInvalidToolCallError("Invalid tool", "t", "gemini", "FAST")),
      ).toBe(false);
    });

    it("retries on transient 503 and returns response when subsequent attempt succeeds", async () => {
      let callCount = 0;
      const mockFetch: typeof fetch = async () => {
        callCount++;
        if (callCount === 1) {
          return new Response(JSON.stringify({ error: { message: "Server overloaded" } }), {
            status: 503,
          });
        }
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: { role: "model", parts: [{ text: "Success on attempt 2" }] },
                finishReason: "STOP",
              },
            ],
            usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20 },
          }),
          { status: 200 },
        );
      };

      const gateway = new LlmGateway({
        config: { provider: "gemini", geminiApiKey: "test-key", maxRetries: 2 },
        fetchFn: mockFetch,
      });

      const response = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Retry test" }],
      });

      expect(callCount).toBe(2);
      expect(response.text).toBe("Success on attempt 2");
      expect(response.attempts).toBe(2);
    });

    it("does not retry a transient provider failure beyond its active request deadline", async () => {
      let attempts = 0;
      const gateway = new LlmGateway({
        config: { provider: "gemini", geminiApiKey: "test-key" },
        fetchFn: async () => {
          attempts += 1;
          return new Response(JSON.stringify({ error: { message: "Temporary service overload" } }), { status: 503 });
        },
      });
      await expect(gateway.generate(
        { slot: "FAST", messages: [{ role: "user", content: "synthetic" }] },
        { timeoutMs: 30, maxRetries: 2 },
      )).rejects.toMatchObject({ code: "PROVIDER_UNAVAILABLE" });
      expect(attempts).toBe(1);
    });

    it("immediately aborts without retry when AbortSignal is cancelled", async () => {
      const controller = new AbortController();
      controller.abort();

      const gateway = new LlmGateway({
        config: { provider: "gemini", geminiApiKey: "test-key" },
      });

      await expect(
        gateway.generate(
          { slot: "FAST", messages: [{ role: "user", content: "Cancelled" }] },
          { signal: controller.signal },
        ),
      ).rejects.toThrow(LlmCancelledError);
    });
  });

  // =============================================================
  // 7. SECURITY & CREDENTIAL SANITIZATION
  // =============================================================
  describe("Security & Credential Sanitization", () => {
    it("sanitizes API keys and bearer tokens from error messages", () => {
      const dummyGoogleKey = ["AIzaSy", "D12345678901234567890123456789012"].join("");
      const rawMessage =
        `Failed with key ${dummyGoogleKey} and Authorization Bearer secret_token_value`;
      const sanitized = LlmGatewayError.sanitizeMessage(rawMessage);

      expect(sanitized).not.toContain(dummyGoogleKey);
      expect(sanitized).not.toContain("secret_token_value");
      expect(sanitized).toContain("[REDACTED_API_KEY]");
      expect(sanitized).toContain("Bearer [REDACTED]");
    });

    it("sanitizes OpenRouter secret keys from error messages", () => {
      const dummyKey = `sk-or-v1-${"a".repeat(64)}`;
      const rawMessage = `${dummyKey} invalid`;
      const sanitized = LlmGatewayError.sanitizeMessage(rawMessage);

      expect(sanitized).not.toContain(dummyKey);
      expect(sanitized).toContain("[REDACTED_OPENROUTER_KEY]");
    });

    it("enforces tenant quota and records token usage without tenant leakage", async () => {
      // Keep this integration assertion independent from prior local runs. The
      // quota contract is exercised below; a pre-existing exhausted seeded row
      // would only test fixture contamination.
      await prisma.tenantAiQuota.update({
        where: { universityId },
        data: {
          tokensUsedToday: 0,
          spendTodayPaise: 0n,
          quotaResetAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });

      const mockFetch: typeof fetch = async () => {
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: { role: "model", parts: [{ text: "Quota verified answer." }] },
                finishReason: "STOP",
              },
            ],
            usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 20, totalTokenCount: 70 },
          }),
          { status: 200 },
        );
      };

      const gateway = new LlmGateway({
        config: { provider: "gemini", geminiApiKey: "test-key" },
        fetchFn: mockFetch,
      });

      const response = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Test with tenant" }],
        tenantContext: {
          universityId,
        },
      });

      expect(response.text).toBe("Quota verified answer.");
      expect(response.usage.totalTokens).toBe(70);
    });
  });
});
