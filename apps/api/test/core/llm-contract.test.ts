import { describe, it, expect } from "vitest";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { GeminiAdapter } from "../../src/core/llm/gemini.adapter";
import { OpenRouterAdapter } from "../../src/core/llm/openrouter.adapter";
import type { ILlmProviderAdapter } from "../../src/core/llm/provider.interface";
import type { LlmRequest, LlmResponse } from "../../src/core/llm/types";

describe("Prompt 42 — Provider Contract Parity Suite (Mock, Gemini, OpenRouter)", () => {
  // Mock fetch responses for Gemini and OpenRouter to run deterministic parity checks
  const mockGeminiFetch: typeof fetch = async () => {
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              role: "model",
              parts: [
                { text: "Parity text response" },
                {
                  functionCall: {
                    name: "events_create_draft",
                    args: { title: "Parity Event" },
                  },
                },
              ],
            },
            finishReason: "STOP",
          },
        ],
        usageMetadata: {
          promptTokenCount: 100,
          candidatesTokenCount: 50,
          totalTokenCount: 150,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const mockOpenRouterFetch: typeof fetch = async () => {
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              role: "assistant",
              content: "Parity text response",
              tool_calls: [
                {
                  id: "call_parity_1",
                  type: "function",
                  function: {
                    name: "events_create_draft",
                    arguments: JSON.stringify({ title: "Parity Event" }),
                  },
                },
              ],
            },
            finish_reason: "tool_calls",
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const providers: Array<{
    name: string;
    adapter: ILlmProviderAdapter;
    modelName: string;
    fetchFn?: typeof fetch;
  }> = [
    {
      name: "MockLlmGateway",
      adapter: new MockLlmGateway({
        turns: [
          {
            response: {
              text: "Parity text response",
              toolCalls: [
                {
                  id: "call_parity_1",
                  name: "events_create_draft",
                  arguments: { title: "Parity Event" },
                },
              ],
              usage: { promptTokens: 100, completionTokens: 50, totalTokens: 150 },
            },
          },
        ],
      }),
      modelName: "mock-fast-v1",
    },
    {
      name: "GeminiAdapter",
      adapter: new GeminiAdapter({ apiKey: "test-gemini-key" }),
      modelName: "gemini-2.5-flash",
      fetchFn: mockGeminiFetch,
    },
    {
      name: "OpenRouterAdapter",
      adapter: new OpenRouterAdapter({ apiKey: "sk-or-test-key" }),
      modelName: "google/gemini-2.5-flash",
      fetchFn: mockOpenRouterFetch,
    },
  ];

  providers.forEach(({ name, adapter, modelName, fetchFn }) => {
    describe(`Provider Contract: ${name}`, () => {
      it("satisfies the ILlmProviderAdapter interface contract", () => {
        expect(typeof adapter.providerId).toBe("string");
        expect(typeof adapter.generate).toBe("function");
        expect(typeof adapter.checkCapabilities).toBe("function");
      });

      it("returns a normalized LlmResponse conforming to core schema", async () => {
        const req: LlmRequest = {
          slot: "FAST",
          messages: [{ role: "user", content: "Test parity" }],
          tools: [
            {
              name: "events_create_draft",
              description: "Draft event",
              parameters: { type: "object" },
            },
          ],
        };

        const res: LlmResponse = await adapter.generate(req, modelName, { fetchFn });

        // Contract assertions across all three providers
        expect(res.provider).toBe(adapter.providerId);
        expect(res.modelName).toBe(modelName);
        expect(res.modelSlot).toBe("FAST");
        expect(typeof res.text).toBe("string");
        expect(Array.isArray(res.toolCalls)).toBe(true);
        expect(res.toolCalls).toHaveLength(1);
        expect(res.toolCalls[0]!.name).toBe("events_create_draft");
        expect(res.toolCalls[0]!.arguments.title).toBe("Parity Event");

        // Usage normalization parity
        expect(res.usage.promptTokens).toBe(100);
        expect(res.usage.completionTokens).toBe(50);
        expect(res.usage.totalTokens).toBe(150);

        // Metadata parity
        expect(typeof res.finishReason).toBe("string");
        expect(res.attempts).toBe(1);
        expect(res.latencyMs).toBeGreaterThanOrEqual(0);
      });
    });
  });
});

