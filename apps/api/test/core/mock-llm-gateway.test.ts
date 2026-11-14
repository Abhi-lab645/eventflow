import { describe, it, expect, beforeEach } from "vitest";
import { z } from "zod";
import {
  MockLlmGateway,
  type MockScriptedTurn,
} from "../../src/core/mock-llm-gateway";
import {
  LlmGateway,
  createLlmGateway,
  LlmRateLimitError,
  LlmProviderUnavailableError,
  LlmTimeoutError,
  LlmCancelledError,
  LlmInvalidToolCallError,
  LlmMockMismatchError,
  LlmConfigurationError,
} from "../../src/core/llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { runGoldenConversation } from "../helpers/golden-fixture-runner";

// Load JSON fixtures
import scenarioA from "../fixtures/golden/scenario-a.json";
import scenarioB from "../fixtures/golden/scenario-b.json";
import scenarioC from "../fixtures/golden/scenario-c.json";
import scenarioD from "../fixtures/golden/scenario-d.json";

describe("Prompt 42 — MockLlmGateway & Deterministic AI Simulation Suite", () => {
  let toolRegistry: ToolRegistry;

  beforeEach(() => {
    toolRegistry = new ToolRegistry();
  });

  // =============================================================
  // 1. PROVIDER SELECTION & PRODUCTION SAFETY GATING
  // =============================================================
  describe("Provider Selection & Production Gating", () => {
    it("selects MockLlmGateway when LLM_PROVIDER=mock without requiring API keys", () => {
      const origEnv = process.env.LLM_PROVIDER;
      const origProfile = process.env.LLM_PROFILE;
      try {
        process.env.LLM_PROVIDER = "mock";
        process.env.LLM_PROFILE = "mock";
        const gateway = createLlmGateway();
        expect(gateway.getProviderId()).toBe("mock");
        expect(gateway.getModelName("FAST")).toBe("mock-fast-v1");
        expect(gateway.getModelName("REASONING")).toBe("mock-reasoning-v1");
      } finally {
        process.env.LLM_PROVIDER = origEnv;
        process.env.LLM_PROFILE = origProfile;
      }
    });

    it("enforces production safety gating: disallows mock provider in production by default", () => {
      const origEnv = process.env.LLM_PROVIDER;
      const origProfile = process.env.LLM_PROFILE;
      const origNodeEnv = process.env.NODE_ENV;
      const origAllow = process.env.ALLOW_MOCK_LLM_IN_PRODUCTION;

      try {
        process.env.LLM_PROVIDER = "mock";
        process.env.LLM_PROFILE = "mock";
        process.env.NODE_ENV = "production";
        delete process.env.ALLOW_MOCK_LLM_IN_PRODUCTION;

        expect(() => createLlmGateway()).toThrow(LlmConfigurationError);
      } finally {
        process.env.LLM_PROVIDER = origEnv;
        process.env.LLM_PROFILE = origProfile;
        process.env.NODE_ENV = origNodeEnv;
        if (origAllow !== undefined) {
          process.env.ALLOW_MOCK_LLM_IN_PRODUCTION = origAllow;
        }
      }
    });
  });

  // =============================================================
  // 2. DETERMINISTIC RESPONSE ENGINE & QUEUE DISPATCH
  // =============================================================
  describe("Deterministic Response Engine", () => {
    it("produces identical deterministic responses for repeated identical turns", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-1",
          expectedUserMessage: "What events are open?",
          response: { text: "Robotics Fest is open." },
        },
      ];

      const gateway1 = new MockLlmGateway({ turns: [...turns] });
      const gateway2 = new MockLlmGateway({ turns: [...turns] });

      const req = {
        slot: "FAST" as const,
        messages: [{ role: "user" as const, content: "What events are open?" }],
      };

      const res1 = await gateway1.generate(req);
      const res2 = await gateway2.generate(req);

      expect(res1.text).toBe("Robotics Fest is open.");
      expect(res2.text).toBe("Robotics Fest is open.");
      expect(res1.finishReason).toBe("stop");
      expect(res2.finishReason).toBe("stop");
    });

    it("dispatches scripted multi-turn sequence in strict chronological order", async () => {
      const turns: MockScriptedTurn[] = [
        { id: "step-1", response: { text: "First reply" } },
        { id: "step-2", response: { text: "Second reply" } },
        { id: "step-3", response: { text: "Third reply" } },
      ];

      const gateway = new MockLlmGateway({ turns });

      const r1 = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Query 1" }],
      });
      const r2 = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Query 2" }],
      });
      const r3 = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Query 3" }],
      });

      expect(r1.text).toBe("First reply");
      expect(r2.text).toBe("Second reply");
      expect(r3.text).toBe("Third reply");
      expect(gateway.getCallCount()).toBe(3);
      gateway.assertAllTurnsConsumed();
    });

    it("throws LlmMockMismatchError when request arrives after turns are exhausted", async () => {
      const turns: MockScriptedTurn[] = [
        { id: "only-turn", response: { text: "Single reply" } },
      ];

      const gateway = new MockLlmGateway({ turns, strictMatching: true });

      await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Valid turn" }],
      });

      await expect(
        gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Unexpected extra turn" }],
        }),
      ).rejects.toThrow(LlmMockMismatchError);
    });

    it("reports assertion failure when expected scripted turns remain unconsumed", async () => {
      const turns: MockScriptedTurn[] = [
        { id: "used-turn", response: { text: "Reply 1" } },
        { id: "unused-turn", response: { text: "Reply 2" } },
      ];

      const gateway = new MockLlmGateway({ turns });

      await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Q1" }],
      });

      expect(() => gateway.assertAllTurnsConsumed()).toThrow(
        /1 scripted turn\(s\) were not consumed.*unused-turn/,
      );
    });
  });

  // =============================================================
  // 3. MODEL SLOTS & STRICT REQUEST MATCHING
  // =============================================================
  describe("Model Slots & Strict Request Matching", () => {
    it("validates FAST vs REASONING slot and rejects mismatched requests with LlmMockMismatchError", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-slot-test",
          expectedSlot: "REASONING",
          response: { text: "Complex plan" },
        },
      ];

      const gateway = new MockLlmGateway({ turns, strictMatching: true });

      await expect(
        gateway.generate({
          slot: "FAST", // Sent FAST, expected REASONING
          messages: [{ role: "user", content: "Plan Techfest" }],
        }),
      ).rejects.toThrow(LlmMockMismatchError);
    });

    it("validates expected user message pattern and rejects mismatched prompts", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-msg-test",
          expectedUserMessage: /hackathon/i,
          response: { text: "Hackathon details" },
        },
      ];

      const gateway = new MockLlmGateway({ turns, strictMatching: true });

      await expect(
        gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Tell me about cultural dance" }],
        }),
      ).rejects.toThrow(LlmMockMismatchError);
    });

    it("validates expected declared tools and rejects if required tool is omitted", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-tools-test",
          expectedAllowedTools: ["venues_check_availability"],
          response: { text: "Venue checked" },
        },
      ];

      const gateway = new MockLlmGateway({ turns, strictMatching: true });

      await expect(
        gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Check venue" }],
          tools: [], // Missing declared tool
        }),
      ).rejects.toThrow(LlmMockMismatchError);
    });
  });

  // =============================================================
  // 4. STRUCTURED TOOL-CALL PROPOSALS & ARGUMENT VALIDATION
  // =============================================================
  describe("Structured Tool-Call Proposals", () => {
    it("proposes structured tool calls and preserves tool call ID", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-tool",
          response: {
            text: "Creating draft...",
            toolCalls: [
              {
                id: "call_fixture_1",
                name: "events_create_draft",
                arguments: { title: "Robotics Fest", capacity: 200 },
              },
            ],
          },
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      const res = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Create draft" }],
        tools: [
          {
            name: "events_create_draft",
            description: "Draft event",
            parameters: { type: "object" },
          },
        ],
      });

      expect(res.toolCalls).toHaveLength(1);
      expect(res.toolCalls[0]!.id).toBe("call_fixture_1");
      expect(res.toolCalls[0]!.name).toBe("events_create_draft");
      expect(res.toolCalls[0]!.arguments.title).toBe("Robotics Fest");
    });

    it("validates proposed tool arguments against registered Zod schemas", async () => {
      toolRegistry.register({
        name: "events_create_draft",
        specialist: "EVENT_OPERATIONS_SPECIALIST",
        description: "Creates draft",
        riskTier: "T1",
        zodInputSchema: z.object({
          title: z.string().min(5),
          capacity: z.number().int().positive(),
        }),
        execute: async () => ({ ok: true }),
      });

      const turns: MockScriptedTurn[] = [
        {
          id: "turn-invalid-args",
          response: {
            toolCalls: [
              {
                id: "call_bad",
                name: "events_create_draft",
                arguments: { title: "No", capacity: -10 }, // Fails min(5) and positive()
              },
            ],
          },
        },
      ];

      const gateway = new MockLlmGateway({ turns, toolRegistry });

      await expect(
        gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Draft" }],
          tools: [
            {
              name: "events_create_draft",
              description: "Draft event",
              parameters: { type: "object" },
            },
          ],
        }),
      ).rejects.toThrow(LlmInvalidToolCallError);
    });

    it("rejects proposal for a tool that is not in request.tools (Rule D3/D4 non-bypass)", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-unauthorized-tool",
          response: {
            toolCalls: [
              {
                id: "call_unauth",
                name: "disburse_event_budget", // Not declared
                arguments: { amountPaise: 100000 },
              },
            ],
          },
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      await expect(
        gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Disburse funds" }],
          tools: [
            { name: "events_create_draft", description: "Draft", parameters: {} },
          ],
        }),
      ).rejects.toThrow(LlmInvalidToolCallError);
    });
  });

  // =============================================================
  // 5. TOKEN USAGE & SIMULATED PRICING
  // =============================================================
  describe("Token Usage Simulation", () => {
    it("simulates explicit token usage accurately without fabricating zeros", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-usage",
          response: {
            text: "Answer with usage",
            usage: {
              promptTokens: 250,
              completionTokens: 80,
              totalTokens: 330,
              reasoningTokens: 20,
            },
          },
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      const res = await gateway.generate({
        slot: "REASONING",
        messages: [{ role: "user", content: "Calculate" }],
      });

      expect(res.usage.promptTokens).toBe(250);
      expect(res.usage.completionTokens).toBe(80);
      expect(res.usage.totalTokens).toBe(330);
      expect(res.usage.reasoningTokens).toBe(20);
      expect(res.usage.estimatedSpendPaise).not.toBeNull();
    });

    it("preserves null usage when usage metadata is omitted in fixture", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-null-usage",
          response: {
            text: "No usage metadata",
            usage: {
              promptTokens: null as any,
              completionTokens: null as any,
              totalTokens: null as any,
            },
          },
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      const res = await gateway.generate({
        slot: "FAST",
        messages: [{ role: "user", content: "Hi" }],
      });

      expect(res.usage.promptTokens).toBeNull();
      expect(res.usage.completionTokens).toBeNull();
      expect(res.usage.totalTokens).toBeNull();
    });
  });

  // =============================================================
  // 6. CONTROLLED FAILURE & CANCELLATION SIMULATION
  // =============================================================
  describe("Failure Injection & Cancellation", () => {
    it("simulates transient 429 rate limit error", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-rate-limit",
          error: new LlmRateLimitError("Rate limit exceeded", "mock", "FAST", 5),
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      try {
        await gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Query" }],
        });
        expect.unreachable();
      } catch (err: any) {
        expect(err).toBeInstanceOf(LlmRateLimitError);
        expect(err.retryAfterSeconds).toBe(5);
        expect(err.isRetryable).toBe(true);
      }
    });

    it("simulates transient 503 provider unavailable error", async () => {
      const turns: MockScriptedTurn[] = [
        {
          id: "turn-503",
          error: new LlmProviderUnavailableError("Provider offline", "mock", "FAST"),
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      await expect(
        gateway.generate({
          slot: "FAST",
          messages: [{ role: "user", content: "Query" }],
        }),
      ).rejects.toThrow(LlmProviderUnavailableError);
    });

    it("aborts and throws LlmCancelledError when AbortSignal is triggered during simulated delay", async () => {
      const controller = new AbortController();

      const turns: MockScriptedTurn[] = [
        {
          id: "turn-delayed",
          delayMs: 500, // 500ms artificial delay
          response: { text: "Will be cancelled" },
        },
      ];

      const gateway = new MockLlmGateway({ turns });

      const promise = gateway.generate(
        { slot: "FAST", messages: [{ role: "user", content: "Cancel me" }] },
        { signal: controller.signal },
      );

      // Trigger abort midway
      setTimeout(() => controller.abort(), 50);

      await expect(promise).rejects.toThrow(LlmCancelledError);
    });
  });

  // =============================================================
  // 7. TEST ISOLATION & PARALLEL EXECUTION
  // =============================================================
  describe("Test Isolation", () => {
    it("maintains strict state isolation between concurrent gateway instances", async () => {
      const gw1 = new MockLlmGateway({
        scenarioId: "scenario-1",
        turns: [{ response: { text: "GW1 Response" } }],
      });

      const gw2 = new MockLlmGateway({
        scenarioId: "scenario-2",
        turns: [{ response: { text: "GW2 Response" } }],
      });

      const [res1, res2] = await Promise.all([
        gw1.generate({ slot: "FAST", messages: [{ role: "user", content: "Hi 1" }] }),
        gw2.generate({ slot: "FAST", messages: [{ role: "user", content: "Hi 2" }] }),
      ]);

      expect(res1.text).toBe("GW1 Response");
      expect(res2.text).toBe("GW2 Response");
      expect(gw1.getCallCount()).toBe(1);
      expect(gw2.getCallCount()).toBe(1);
    });
  });

  // =============================================================
  // 8. GOLDEN CONVERSATION FIXTURE REPLAYS (SCENARIOS A - D)
  // =============================================================
  describe("Golden Conversation Replays (Scenarios A - D)", () => {
    it("replays Scenario A (Event Creation & Multi-Tier Approval Flow)", async () => {
      const result = await runGoldenConversation(scenarioA);

      expect(result.success).toBe(true);
      expect(result.scenario).toBe("A");
      expect(result.passedTurns).toBe(3);
      expect(result.pendingDependencies).toHaveLength(1);
      expect(result.pendingDependencies[0]).toContain("Prompt 43");
    });

    it("replays Scenario B (Student Registration & QR Pass Flow)", async () => {
      const result = await runGoldenConversation(scenarioB);

      expect(result.success).toBe(true);
      expect(result.scenario).toBe("B");
      expect(result.passedTurns).toBe(2);
      expect(result.pendingDependencies).toHaveLength(1);
      expect(result.pendingDependencies[0]).toContain("AttendeeExperienceSpecialist");
    });

    it("replays Scenario C (Live Incident & Relocation Broadcast Flow)", async () => {
      const result = await runGoldenConversation(scenarioC);

      expect(result.success).toBe(true);
      expect(result.scenario).toBe("C");
      expect(result.passedTurns).toBe(2);
      expect(result.pendingDependencies).toHaveLength(1);
      expect(result.pendingDependencies[0]).toContain("CommunicationsSpecialist");
    });

    it("replays Scenario D (Post-Event Close-Out & Financial Settlement Flow)", async () => {
      const result = await runGoldenConversation(scenarioD);

      expect(result.success).toBe(true);
      expect(result.scenario).toBe("D");
      expect(result.passedTurns).toBe(2);
      expect(result.pendingDependencies).toHaveLength(1);
      expect(result.pendingDependencies[0]).toContain("FinanceSettlementSpecialist");
    });
  });
});

