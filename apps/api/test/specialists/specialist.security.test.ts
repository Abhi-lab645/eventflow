import { describe, it, expect } from "vitest";
import { z } from "zod";
import { RiskTier } from "@eventflow/db";
import { specialistRegistry } from "../../src/specialists/specialist.registry";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { resolveSpecialistTools } from "../../src/specialists/specialist.tool-resolver";
import type { SpecialistConfig } from "../../src/specialists/specialist.types";

describe("Specialist Security Invariants & LLM Integration (Prompt 43)", () => {
  it("enforces universal shared invariants across all 9 specialists", () => {
    for (const config of specialistRegistry.list()) {
      const instructions = specialistRegistry.getEffectiveInstructions(config.id);

      // Core architectural invariants (Sections 16 & 21)
      expect(instructions).toContain("CORE ARCHITECTURAL AND SECURITY INVARIANTS (NEVER VIOLATE)");
      expect(instructions).toContain("SessionPrincipal context is authoritative");
      expect(instructions).toContain("Never execute SQL, Prisma, or direct database commands");
      expect(instructions).toContain("Never bypass PolicyEngine authorization");
      expect(instructions).toContain("High-impact operations (T2 resource-committing and T3");
      expect(instructions).toContain("Human Governance (Rule D6)");
      expect(instructions).toContain("Truthful Result States");
      expect(instructions).toContain("Never expose private API credentials");
    }
  });

  it("enforces admin anti-backdoor invariant", () => {
    const adminInstructions = specialistRegistry.getEffectiveInstructions("admin");
    expect(adminInstructions).toMatch(/NO SUPERUSER BACKDOOR/i);
    expect(adminInstructions).toMatch(/does NOT grant administrative privileges to the caller/i);
    expect(adminInstructions).toMatch(/SessionPrincipal/i);
    expect(adminInstructions).toMatch(/Tier 3/i);
    expect(adminInstructions).toMatch(/strict confirmation/i);
  });

  it("enforces finance currency and spending approval invariants", () => {
    const financeInstructions = specialistRegistry.getEffectiveInstructions("finance");
    expect(financeInstructions).toMatch(/integer paise/i);
    expect(financeInstructions).toMatch(/₹1 = 100 paise/i);
    expect(financeInstructions).toMatch(/Tier 2 \/ Tier 3 actions requiring explicit human confirmation/i);
    expect(financeInstructions).toMatch(/Rely strictly on backend calculations/i);
  });

  it("enforces governance Rule D6 human approval invariant", () => {
    const govInstructions = specialistRegistry.getEffectiveInstructions("governance");
    expect(govInstructions).toMatch(/never decide an approval autonomously/i);
    expect(govInstructions).toMatch(/D6/i);
    expect(govInstructions).toMatch(/human approver/i);
  });

  it("enforces logistics non-overlapping and capacity invariants", () => {
    const logInstructions = specialistRegistry.getEffectiveInstructions("logistics");
    expect(logInstructions).toMatch(/non-overlapping/i);
    expect(logInstructions).toMatch(/capacity/i);
    expect(logInstructions).toMatch(/Never assume a venue is vacant without an authoritative tool check/i);
  });

  it("enforces audience privacy and broadcast confirmation invariants", () => {
    const audInstructions = specialistRegistry.getEffectiveInstructions("audience");
    expect(audInstructions).toMatch(/privacy/i);
    expect(audInstructions).toMatch(/Tier 3/i);
    expect(audInstructions).toMatch(/confirmation/i);
  });

  it("integrates specialist declarations and instructions with MockLlmGateway", async () => {
    // Set up a mock tool registry with a registered tool
    const customRegistry = new ToolRegistry();
    customRegistry.register({
      name: "search_events",
      specialist: "planner",
      description: "Search university events matching a query",
      zodInputSchema: z.object({
        query: z.string().describe("Search term for event title or description"),
        limit: z.number().int().optional().default(10),
      }),
      riskTier: RiskTier.T0,
      execute: async () => ({ count: 1, items: [{ id: "evt_1", title: "Hackathon 2026" }] }),
    });

    const plannerConfig = specialistRegistry.get("planner");
    const resolved = resolveSpecialistTools(plannerConfig, customRegistry);

    expect(resolved.providerDeclarations.some((d) => d.name === "search_events")).toBe(true);

    // Initialize MockLlmGateway with a scripted turn
    const mockGateway = new MockLlmGateway({
      toolRegistry: customRegistry,
      turns: [
        {
          id: "turn-planner-test",
          response: {
            text: "I am searching for events matching 'Hackathon'.",
            publicSummary: "User requested event lookup; using search_events tool.",
            toolCalls: [
              {
                id: "call_mock_1",
                name: "search_events",
                arguments: { query: "Hackathon", limit: 5 },
              },
            ],
          },
        },
      ],
    });

    const effectivePrompt = specialistRegistry.getEffectiveInstructions("planner");

    // Execute generation with specialist context
    const response = await mockGateway.generate({
      systemInstruction: effectivePrompt,
      messages: [
        {
          role: "user",
          content: "Can you find hackathon events?",
        },
      ],
      tools: resolved.providerDeclarations,
      slot: "FAST",
    });

    expect(response.text).toBe("I am searching for events matching 'Hackathon'.");
    expect(response.publicSummary).toBe("User requested event lookup; using search_events tool.");
    expect(response.toolCalls).toHaveLength(1);
    const firstCall = response.toolCalls?.[0];
    expect(firstCall?.name).toBe("search_events");
    expect(firstCall?.arguments).toEqual({ query: "Hackathon", limit: 5 });
    expect(response.usage.totalTokens).toBeGreaterThan(0);
    expect(mockGateway.getCallCount()).toBe(1);
    mockGateway.assertAllTurnsConsumed();
  });
});
