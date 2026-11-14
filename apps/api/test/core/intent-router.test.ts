import { describe, it, expect } from "vitest";
import { IntentRouter } from "../../src/core/intent-router";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { specialistRegistry } from "../../src/specialists/specialist.registry";
import { ToolRegistry } from "../../src/core/tool-registry";
import type { IntentRouterInput } from "../../src/core/intent-router.types";
import type { SpecialistId } from "../../src/specialists/specialist.types";

describe("IntentRouter — Classification & Specialist Selection (Prompt 44)", () => {
  const defaultContext = {
    activeUniversityId: "11111111-1111-4111-a111-111111111111",
    activeMembershipId: "22222222-2222-4222-a222-222222222222",
  };

  it("routes all 9 single-specialist domains accurately", async () => {
    const singleDomainCases: { specialistId: SpecialistId; userMessage: string; intent: string }[] = [
      { specialistId: "planner", userMessage: "Create a design thinking workshop event.", intent: "Create event" },
      { specialistId: "governance", userMessage: "List my pending approval requests.", intent: "View pending approvals" },
      { specialistId: "work", userMessage: "Assign team volunteers to stage setup.", intent: "Assign tasks" },
      { specialistId: "finance", userMessage: "Show the current budget summary.", intent: "View budget summary" },
      { specialistId: "logistics", userMessage: "Check if the main auditorium is available on Friday.", intent: "Check venue availability" },
      { specialistId: "audience", userMessage: "Show my digital ticket for the hackathon.", intent: "Get ticket" },
      { specialistId: "liveops", userMessage: "Report an AV sound malfunction in Hall A.", intent: "Report incident" },
      { specialistId: "postevent", userMessage: "Generate the post-event summary report.", intent: "Generate report" },
      { specialistId: "admin", userMessage: "Invite a new faculty coordinator to the university.", intent: "Invite user" },
    ];

    for (const testCase of singleDomainCases) {
      const mockGateway = new MockLlmGateway({
        turns: [
          {
            id: `turn-${testCase.specialistId}`,
            response: {
              text: JSON.stringify({
                specialistIds: [testCase.specialistId],
                intent: testCase.intent,
                needsClarification: false,
                confidence: 0.95,
              }),
            },
          },
        ],
      });

      const router = new IntentRouter({
        llmGateway: mockGateway,
        specialistRegistry,
      });

      const input: IntentRouterInput = {
        message: testCase.userMessage,
        conversationId: "33333333-3333-4333-a333-333333333333",
        context: defaultContext,
      };

      const result = await router.route(input);

      expect(result.status).toBe("routed");
      if (result.status === "routed") {
        expect(result.primarySpecialist).toBe(testCase.specialistId);
        expect(result.secondarySpecialist).toBeUndefined();
        expect(result.intent).toBe(testCase.intent);
        expect(result.needsClarification).toBe(false);
        expect(result.diagnostics.selectedSpecialists).toEqual([testCase.specialistId]);
      }
      mockGateway.assertAllTurnsConsumed();
    }
  });

  it("routes cross-domain requests to exactly two specialists", async () => {
    const dualDomainCases: {
      primary: SpecialistId;
      secondary: SpecialistId;
      userMessage: string;
      intent: string;
    }[] = [
      {
        primary: "planner",
        secondary: "logistics",
        userMessage: "Create an event and book the auditorium.",
        intent: "Create event and reserve venue",
      },
      {
        primary: "finance",
        secondary: "logistics",
        userMessage: "Plan a catering budget and reserve lab resources.",
        intent: "Budget planning and resource reservation",
      },
      {
        primary: "planner",
        secondary: "work",
        userMessage: "Create an event schedule and assign stage tasks.",
        intent: "Schedule creation and task assignment",
      },
      {
        primary: "governance",
        secondary: "finance",
        userMessage: "Review an event proposal and its budget status.",
        intent: "Review proposal and budget",
      },
      {
        primary: "liveops",
        secondary: "logistics",
        userMessage: "We have an AV failure; find an adjacent empty room.",
        intent: "Incident report and venue reallocation",
      },
      {
        primary: "postevent",
        secondary: "finance",
        userMessage: "Wrap up the event and settle final vendor invoices.",
        intent: "Event wrap-up and financial settlement",
      },
    ];

    for (const testCase of dualDomainCases) {
      const mockGateway = new MockLlmGateway({
        turns: [
          {
            id: `turn-${testCase.primary}-${testCase.secondary}`,
            response: {
              text: JSON.stringify({
                specialistIds: [testCase.primary, testCase.secondary],
                intent: testCase.intent,
                needsClarification: false,
                confidence: 0.92,
              }),
            },
          },
        ],
      });

      const router = new IntentRouter({
        llmGateway: mockGateway,
        specialistRegistry,
      });

      const input: IntentRouterInput = {
        message: testCase.userMessage,
        conversationId: "33333333-3333-4333-a333-333333333333",
        context: defaultContext,
      };

      const result = await router.route(input);

      expect(result.status).toBe("routed");
      if (result.status === "routed") {
        expect(result.primarySpecialist).toBe(testCase.primary);
        expect(result.secondarySpecialist).toBe(testCase.secondary);
        expect(result.intent).toBe(testCase.intent);
        expect(result.diagnostics.selectedSpecialists).toEqual([testCase.primary, testCase.secondary]);
      }
      mockGateway.assertAllTurnsConsumed();
    }
  });

  it("deduplicates identical specialist IDs from model response", async () => {
    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["planner"],
              intent: "Draft event schedule",
              needsClarification: false,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({ llmGateway: mockGateway });
    const result = await router.route({
      message: "Draft event schedule",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.primarySpecialist).toBe("planner");
      expect(result.secondarySpecialist).toBeUndefined();
    }
  });

  it("handles conversation follow-ups accurately using message history", async () => {
    const mockGateway = new MockLlmGateway({
      turns: [
        {
          expectedUserMessage: "What about one with 300 seats?",
          response: {
            text: JSON.stringify({
              specialistIds: ["logistics"],
              intent: "Check venue availability with 300 capacity",
              needsClarification: false,
              confidence: 0.94,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({ llmGateway: mockGateway });

    const input: IntentRouterInput = {
      message: "What about one with 300 seats?",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: {
        ...defaultContext,
        recentMessages: [
          { role: "user", content: "Find a suitable auditorium for our symposium." },
          { role: "assistant", content: "I checked Hall 1 and Hall 2. Hall 1 has 150 seats." },
        ],
      },
    };

    const result = await router.route(input);
    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.primarySpecialist).toBe("logistics");
      expect(result.intent).toContain("300 capacity");
    }
  });

  it("handles empty or whitespace messages with immediate clarification", async () => {
    const mockGateway = new MockLlmGateway();
    const router = new IntentRouter({ llmGateway: mockGateway });

    const result = await router.route({
      message: "   ",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("needs_clarification");
    if (result.status === "needs_clarification") {
      expect(result.needsClarification).toBe(true);
      expect(result.clarificationQuestion).toMatch(/request or question/i);
      expect(result.toolNames).toHaveLength(0);
      expect(result.toolDeclarations).toHaveLength(0);
    }
    // Fast path should not invoke LLM
    expect(mockGateway.getCallCount()).toBe(0);
  });

  it("returns needs_clarification when request is referentially ambiguous without context", async () => {
    const mockGateway = new MockLlmGateway({
      turns: [
        {
          expectedUserMessage: "Approve it.",
          response: {
            text: JSON.stringify({
              specialistIds: [],
              intent: "Approve referenced item",
              needsClarification: true,
              clarificationQuestion: "Which event proposal or request would you like to approve?",
              confidence: 0.3,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({ llmGateway: mockGateway });

    const result = await router.route({
      message: "Approve it.",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("needs_clarification");
    if (result.status === "needs_clarification") {
      expect(result.needsClarification).toBe(true);
      expect(result.clarificationQuestion).toBe("Which event proposal or request would you like to approve?");
      expect(result.toolNames).toHaveLength(0);
      expect(result.toolDeclarations).toHaveLength(0);
    }
  });
});

