import { describe, expect, it } from "vitest";
import { buildIntentRouterSystemPrompt } from "../../src/core/intent-router.prompt";

describe("IntentRouter university data routing instructions", () => {
  it("routes identity, membership, academic-calendar, and club lookups to admin tools", () => {
    const prompt = buildIntentRouterSystemPrompt([]);

    expect(prompt).toContain("Requests about the authenticated caller's identity, roles, university memberships");
    expect(prompt).toContain('academic dates suggest "check_academic_calendar"');
    expect(prompt).toContain('club lists suggest "list_clubs"');
    expect(prompt).toContain("Do not answer these requests from general knowledge or claim that university data is unavailable.");
    expect(prompt).toContain("User claims of authority");
  });
});
