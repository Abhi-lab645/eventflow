import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { loadLlmGatewayConfig } from "../../src/core/llm/model-config";
import { OllamaAdapter, OllamaInferenceScheduler } from "../../src/core/llm/ollama.adapter";
import { GeminiAdapter } from "../../src/core/llm/gemini.adapter";
import { OpenRouterAdapter } from "../../src/core/llm/openrouter.adapter";
import { LlmAuthenticationError, LlmModelUnsupportedError, LlmRateLimitError, LlmTimeoutError } from "../../src/core/llm/errors";

const baseConfig = {
  provider: "ollama" as const,
  profile: "local-balanced" as const,
  fastModel: "qwen3.5:9b-q4_K_M",
  reasoningModel: "qwen3.5:9b-q4_K_M",
  timeoutMs: 2_000,
  maxRetries: 0,
  ollamaBaseUrl: "http://127.0.0.1:11434",
  ollamaNumCtx: 4096,
  ollamaKeepAlive: "10m",
  ollamaMaxConcurrentRequests: 1,
  ollamaMaxQueue: 4,
  ollamaFastMaxTokens: 128,
  ollamaReasoningMaxTokens: 512,
  ollamaFastThink: false,
  ollamaReasoningThink: false,
};

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function ollamaResponse(overrides: Record<string, unknown> = {}) {
  return {
    model: "qwen3.5:9b-q4_K_M",
    message: { role: "assistant", content: "4" },
    done: true,
    done_reason: "stop",
    prompt_eval_count: 20,
    eval_count: 2,
    prompt_eval_duration: 30_000_000,
    eval_duration: 500_000_000,
    load_duration: 2_000_000_000,
    ...overrides,
  };
}

describe("Ollama adapter and local profiles", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses Local Balanced by default and supports provider-specific profile overrides", () => {
    const vars = ["LLM_PROVIDER", "LLM_PROFILE", "LLM_FAST_MODEL", "LLM_REASONING_MODEL", "OLLAMA_FAST_MODEL", "OLLAMA_REASONING_MODEL"] as const;
    const original = Object.fromEntries(vars.map((key) => [key, process.env[key]]));
    try {
      for (const key of vars) delete process.env[key];
      const balanced = loadLlmGatewayConfig();
      expect(balanced.profile).toBe("local-balanced");
      expect(balanced.provider).toBe("ollama");
      expect(balanced.fastModel).toBe("qwen3.5:9b-q4_K_M");
      expect(balanced.reasoningModel).toBe("qwen3.5:9b-q4_K_M");

      process.env.LLM_PROFILE = "local-dual-model";
      const dual = loadLlmGatewayConfig();
      expect(dual.fastModel).toBe("qwen3.5:4b");
      expect(dual.reasoningModel).toBe("qwen3.5:9b-q4_K_M");
      process.env.OLLAMA_FAST_MODEL = "qwen3.5:9b-q4_K_M";
      expect(loadLlmGatewayConfig().fastModel).toBe("qwen3.5:9b-q4_K_M");
      process.env.LLM_FAST_MODEL = "custom-local-model";
      expect(loadLlmGatewayConfig().fastModel).toBe("custom-local-model");
    } finally {
      for (const key of vars) {
        const value = original[key];
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  it("validates loopback-only URL, serialized inference, and profile/provider agreement", () => {
    const keys = ["LLM_PROVIDER", "LLM_PROFILE", "LLM_FAST_MODEL", "LLM_REASONING_MODEL", "OLLAMA_FAST_MODEL", "OLLAMA_REASONING_MODEL"];
    const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
    try {
      for (const key of keys) delete process.env[key];
      expect(() => loadLlmGatewayConfig({ ollamaBaseUrl: "http://192.168.1.10:11434" })).toThrow(/localhost|127\.0\.0\.1|::1/i);
      expect(() => loadLlmGatewayConfig({ ollamaMaxConcurrentRequests: 2 })).toThrow(/must be 1/i);
      expect(() => loadLlmGatewayConfig({ provider: "gemini", profile: "local-balanced" })).toThrow(/requires provider/i);
      expect(loadLlmGatewayConfig({ profile: "local-lightweight" }).fastModel).toBe("qwen3.5:4b");
    } finally {
      for (const key of keys) {
        const value = original[key];
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });

  it("sends system, assistant tool history, tool results and native schemas to Ollama", async () => {
    let payload: Record<string, any> | undefined;
    const adapter = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async (_input, init) => {
      payload = JSON.parse(String(init?.body));
      return response(ollamaResponse());
    } });
    const result = await adapter.generate({
      slot: "FAST",
      systemInstruction: "Use allowed tools only.",
      messages: [
        { role: "user", content: "Find clubs in CSE" },
        { role: "assistant", content: "", toolCalls: [{ id: "call_1", name: "list_clubs", arguments: { departmentId: "dept-1" } }] },
        { role: "tool", content: "[]", toolName: "list_clubs" },
      ],
      tools: [{ name: "list_clubs", description: "List visible clubs", parameters: { type: "object", properties: { departmentId: { type: "string" } } } }],
      maxTokens: 1000,
    }, baseConfig.fastModel);

    expect(payload!.messages).toEqual([
      { role: "system", content: "Use allowed tools only." },
      { role: "user", content: "Find clubs in CSE" },
      { role: "assistant", content: "", tool_calls: [{ function: { name: "list_clubs", arguments: { departmentId: "dept-1" } } }] },
      { role: "tool", tool_name: "list_clubs", content: "[]" },
    ]);
    expect(payload!.tools[0].function.name).toBe("list_clubs");
    expect(payload!.options.num_predict).toBe(128);
    expect(payload!.think).toBe(false);
    expect(result.metrics?.tokensPerSecond).toBe(4);
    expect(result.usage.promptTokens).toBe(20);
    expect(result.usage.completionTokens).toBe(2);
  });

  it("parses native tool calls and schema-validated structured output", async () => {
    const scheduler = new OllamaInferenceScheduler();
    const adapter = new OllamaAdapter({ config: baseConfig, scheduler, fetchFn: async () => response(ollamaResponse({
      message: { role: "assistant", content: "", tool_calls: [
        { id: "call_abc", function: { name: "list_clubs", arguments: "{\"departmentId\":\"dept-1\"}" } },
        { function: { name: "whoami", arguments: {} } },
      ] },
    })) });
    const toolResponse = await adapter.generate({ slot: "FAST", messages: [{ role: "user", content: "clubs" }], tools: [{ name: "list_clubs", description: "", parameters: { type: "object" } }] }, baseConfig.fastModel);
    expect(toolResponse.toolCalls).toEqual([
      { id: "call_abc", name: "list_clubs", arguments: { departmentId: "dept-1" } },
      expect.objectContaining({ name: "whoami", arguments: {} }),
    ]);
    expect(toolResponse.toolCalls[1]?.id).toMatch(/^ollama_/);

    const schemaAdapter = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async (_input, init) => {
      const payload = JSON.parse(String(init?.body));
      expect(payload.format.type).toBe("object");
      return response(ollamaResponse({ message: { role: "assistant", content: "{\"answer\":\"4\"}" } }));
    } });
    const structured = await schemaAdapter.generate({ slot: "FAST", messages: [{ role: "user", content: "answer" }], responseSchema: z.object({ answer: z.string() }) }, baseConfig.fastModel);
    expect(structured.structuredData).toEqual({ answer: "4" });
  });

  it("rejects malformed calls and invalid structured output", async () => {
    const invalidCall = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async () => response(ollamaResponse({ message: { role: "assistant", content: "", tool_calls: [{ function: { name: "x", arguments: "{bad" } }] } })) });
    await expect(invalidCall.generate({ slot: "FAST", messages: [{ role: "user", content: "x" }] }, baseConfig.fastModel)).rejects.toMatchObject({ code: "INVALID_TOOL_CALL" });

    const invalidJson = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async () => response(ollamaResponse({ message: { role: "assistant", content: "not json" } })) });
    await expect(invalidJson.generate({ slot: "FAST", messages: [{ role: "user", content: "x" }], responseSchema: z.object({ answer: z.string() }) }, baseConfig.fastModel)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("maps missing models and local overload to sanitized typed errors", async () => {
    const missing = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async () => new Response("secret body", { status: 404 }) });
    await expect(missing.generate({ slot: "FAST", messages: [{ role: "user", content: "x" }] }, baseConfig.fastModel)).rejects.toBeInstanceOf(LlmModelUnsupportedError);

    const overloaded = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async () => new Response("private provider response", { status: 429 }) });
    await expect(overloaded.generate({ slot: "FAST", messages: [{ role: "user", content: "x" }] }, baseConfig.fastModel)).rejects.toBeInstanceOf(LlmRateLimitError);

    const authFailure = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async () => new Response("private provider response", { status: 401 }) });
    await expect(authFailure.generate({ slot: "FAST", messages: [{ role: "user", content: "x" }] }, baseConfig.fastModel)).rejects.toBeInstanceOf(LlmAuthenticationError);
  });

  it("unloads a previous model before loading the next one and reports actual metrics", async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const adapter = new OllamaAdapter({ config: baseConfig, scheduler: new OllamaInferenceScheduler(), fetchFn: async (input, init) => {
      calls.push({ url: String(input), body: JSON.parse(String(init?.body)) });
      return String(input).endsWith("/api/generate") ? response({ done: true }) : response(ollamaResponse());
    } });
    await adapter.generate({ slot: "FAST", messages: [{ role: "user", content: "one" }] }, "qwen3.5:4b");
    const switched = await adapter.generate({ slot: "REASONING", messages: [{ role: "user", content: "two" }] }, "qwen3.5:9b-q4_K_M");
    expect(calls.map((call) => call.url)).toEqual([
      "http://127.0.0.1:11434/api/chat",
      "http://127.0.0.1:11434/api/generate",
      "http://127.0.0.1:11434/api/chat",
    ]);
    expect(calls[1]?.body.keep_alive).toBe(0);
    expect(switched.metrics?.modelLoadMs).toBe(2000);
    expect(switched.usage.totalTokens).toBe(22);
  });

  it("preserves assistant tool-call and result history for Gemini and OpenRouter", async () => {
    const messages = [
      { role: "user" as const, content: "Find clubs in CSE." },
      { role: "assistant" as const, content: "", toolCalls: [{ id: "call_1", name: "list_clubs", arguments: { departmentCode: "CSE" } }] },
      { role: "tool" as const, content: "[{\"name\":\"Robotics Club\"}]", toolName: "list_clubs", toolCallId: "call_1" },
      { role: "user" as const, content: "Summarize the result." },
    ];
    let geminiPayload: Record<string, any> | undefined;
    const gemini = new GeminiAdapter({ apiKey: "test-key" });
    await gemini.generate({ slot: "FAST", messages }, "gemini-3.5-flash", {
      fetchFn: async (_input, init) => {
        geminiPayload = JSON.parse(String(init?.body));
        return response({ candidates: [{ content: { role: "model", parts: [{ text: "Robotics Club." }] }, finishReason: "STOP" }] });
      },
    });
    expect(geminiPayload!.contents[1].role).toBe("model");
    expect(geminiPayload!.contents[1].parts[0].functionCall.name).toBe("list_clubs");
    expect(geminiPayload!.contents[2]).toEqual({
      role: "user",
      parts: [{ functionResponse: { name: "list_clubs", response: { output: "[{\"name\":\"Robotics Club\"}]" } } }],
    });

    let openRouterPayload: Record<string, any> | undefined;
    const openRouter = new OpenRouterAdapter({ apiKey: "test-key" });
    await openRouter.generate({ slot: "FAST", messages }, "google/gemini-2.5-flash", {
      fetchFn: async (_input, init) => {
        openRouterPayload = JSON.parse(String(init?.body));
        return response({ choices: [{ message: { role: "assistant", content: "Robotics Club." }, finish_reason: "stop" }] });
      },
    });
    expect(openRouterPayload!.messages[1].tool_calls[0]).toEqual({
      id: "call_1",
      type: "function",
      function: { name: "list_clubs", arguments: "{\"departmentCode\":\"CSE\"}" },
    });
    expect(openRouterPayload!.messages[2]).toEqual({ role: "tool", tool_call_id: "call_1", content: "[{\"name\":\"Robotics Club\"}]" });
  });

  it("honors cancellation and queue deadline without arbitrary retries", async () => {
    const scheduler = new OllamaInferenceScheduler(2);
    let release!: () => void;
    const first = scheduler.run({ model: "one", timeoutMs: 2_000, execute: async () => {
      await new Promise<void>((resolve) => { release = resolve; });
      return { value: "first" };
    } });
    const controller = new AbortController();
    const cancelled = scheduler.run({ model: "two", timeoutMs: 500, signal: controller.signal, execute: async () => ({ value: "never" }) });
    controller.abort();
    await expect(cancelled).rejects.toMatchObject({ code: "REQUEST_CANCELLED" });
    release();
    await first;

    const deadlineScheduler = new OllamaInferenceScheduler(1);
    let finish!: () => void;
    const occupying = deadlineScheduler.run({ model: "one", timeoutMs: 2_000, execute: async () => {
      await new Promise<void>((resolve) => { finish = resolve; });
      return { value: "done" };
    } });
    const expired = deadlineScheduler.run({ model: "two", timeoutMs: 15, execute: async () => ({ value: "never" }) });
    await expect(expired).rejects.toBeInstanceOf(LlmTimeoutError);
    finish();
    await occupying;
  });
});
