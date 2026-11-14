import { describe, it, expect } from "vitest";
import { z } from "zod";
import { RiskTier } from "@eventflow/db";
import { IntentRouter } from "../../src/core/intent-router";
import { MockLlmGateway } from "../../src/core/mock-llm-gateway";
import { ToolRegistry } from "../../src/core/tool-registry";
import { SpecialistRegistry } from "../../src/specialists/specialist.registry";
import type { SessionPrincipal } from "../../src/core/identity.resolver";

describe("IntentRouter — Tool Selection & Budgeting (Prompt 44)", () => {
  const defaultContext = {
    activeUniversityId: "11111111-1111-4111-a111-111111111111",
    activeMembershipId: "22222222-2222-4222-a222-222222222222",
  };

  it("resolves registered candidate tools and safely excludes unregistered tools", async () => {
    const customToolRegistry = new ToolRegistry();
    // Register 3 tools for planner
    customToolRegistry.register({
      name: "search_events",
      specialist: "planner",
      description: "Search events",
      zodInputSchema: z.object({ query: z.string() }),
      riskTier: RiskTier.T0,
      execute: async () => ({ events: [] }),
    });

    customToolRegistry.register({
      name: "get_event",
      specialist: "planner",
      description: "Get event details",
      zodInputSchema: z.object({ id: z.string().uuid() }),
      riskTier: RiskTier.T0,
      execute: async () => ({ event: null }),
    });

    customToolRegistry.register({
      name: "create_event",
      specialist: "planner",
      description: "Create draft event",
      zodInputSchema: z.object({ title: z.string() }),
      riskTier: RiskTier.T1,
      permissionCode: "event.create",
      execute: async () => ({ id: "1" }),
    });

    // Note: 'submit_proposal', 'publish_event', etc. are NOT registered in customToolRegistry

    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["planner"],
              intent: "Search and create event",
              needsClarification: false,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({
      llmGateway: mockGateway,
      toolRegistry: customToolRegistry,
    });

    const result = await router.route({
      message: "Help me create an event",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.toolNames).toEqual(["search_events", "get_event", "create_event"]);
      expect(result.toolDeclarations).toHaveLength(3);
      expect(result.diagnostics.candidateToolCount).toBe(13); // planner declares 13 toolNames (11 event tools + 2 reasoning tools)
      expect(result.diagnostics.filteredToolCount).toBe(3); // only 3 registered
      expect(result.diagnostics.effectiveToolCount).toBe(3);
    }
  });

  it("unions tool catalogs across dual specialists without duplicate tool names", async () => {
    const customToolRegistry = new ToolRegistry();

    // Planner tool
    customToolRegistry.register({
      name: "create_event",
      specialist: "planner",
      description: "Create event",
      zodInputSchema: z.object({ title: z.string() }),
      riskTier: RiskTier.T1,
      execute: async () => ({ id: "1" }),
    });

    // Logistics tool
    customToolRegistry.register({
      name: "check_venue_availability",
      specialist: "logistics",
      description: "Check venue",
      zodInputSchema: z.object({ venueId: z.string() }),
      riskTier: RiskTier.T0,
      execute: async () => ({ available: true }),
    });

    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["planner", "logistics"],
              intent: "Create event and check venue",
              needsClarification: false,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({
      llmGateway: mockGateway,
      toolRegistry: customToolRegistry,
    });

    const result = await router.route({
      message: "Create hackathon and check auditorium",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.toolNames).toContain("create_event");
      expect(result.toolNames).toContain("check_venue_availability");
      expect(new Set(result.toolNames).size).toBe(result.toolNames.length);
    }
  });

  it("prioritizes tools and caps at maxTools (12) when candidate pool overflows", async () => {
    const customToolRegistry = new ToolRegistry();

    // Register 15 tools
    for (let i = 1; i <= 15; i++) {
      const name = i <= 8 ? `planner_tool_${i}` : `logistics_tool_${i}`;
      customToolRegistry.register({
        name,
        specialist: i <= 8 ? "planner" : "logistics",
        description: `Description for ${name}`,
        zodInputSchema: z.object({ val: z.string() }),
        riskTier: i % 2 === 0 ? RiskTier.T0 : RiskTier.T1,
        execute: async () => ({ ok: true }),
      });
    }

    // Mock custom specialist registry with 15 registered tools across planner & logistics
    const customSpecialists = new SpecialistRegistry();

    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["planner", "logistics"],
              intent: "Complex operation with many tools",
              needsClarification: false,
              suggestedTools: ["planner_tool_1", "logistics_tool_15"],
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({
      llmGateway: mockGateway,
      toolRegistry: customToolRegistry,
    });

    // Provide tools directly to test budget capping
    const result = await router.route(
      {
        message: "Run multi-tool action",
        conversationId: "33333333-3333-4333-a333-333333333333",
        context: defaultContext,
      },
      { maxTools: 12 },
    );

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.toolNames.length).toBeLessThanOrEqual(12);
      expect(result.toolDeclarations.length).toBeLessThanOrEqual(12);
    }
  });

  it("excludes human-only tools from autonomous LLM tool declarations (Rule D6)", async () => {
    const customToolRegistry = new ToolRegistry();

    // T0 read tool (autonomous)
    customToolRegistry.register({
      name: "get_approval_status",
      specialist: "governance",
      description: "Get approval status",
      zodInputSchema: z.object({ requestId: z.string() }),
      riskTier: RiskTier.T0,
      execute: async () => ({ status: "PENDING" }),
    });

    // Human-only tool (Rule D6 - never autonomous for AI)
    customToolRegistry.register({
      name: "decide_approval",
      specialist: "governance",
      description: "Decide on approval request",
      zodInputSchema: z.object({ decision: z.enum(["APPROVE", "REJECT"]) }),
      riskTier: RiskTier.T3,
      isHumanOnly: true,
      execute: async () => ({ ok: true }),
    });

    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["governance"],
              intent: "Check and decide approvals",
              needsClarification: false,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({
      llmGateway: mockGateway,
      toolRegistry: customToolRegistry,
    });

    const result = await router.route({
      message: "Check my approvals",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.toolNames).toContain("get_approval_status");
      // decide_approval MUST be excluded because isHumanOnly === true
      expect(result.toolNames).not.toContain("decide_approval");
      expect(result.diagnostics.excludedTools?.some((e) => e.includes("Rule D6"))).toBe(true);
    }
  });

  it("prefilters permissioned tools when caller principal lacks permission", async () => {
    const customToolRegistry = new ToolRegistry();

    // Tool requiring event.create
    customToolRegistry.register({
      name: "create_event",
      specialist: "planner",
      description: "Create draft event",
      zodInputSchema: z.object({ title: z.string() }),
      riskTier: RiskTier.T1,
      permissionCode: "event.create",
      execute: async () => ({ id: "1" }),
    });

    // Tool requiring event.read (public/all members)
    customToolRegistry.register({
      name: "search_events",
      specialist: "planner",
      description: "Search events",
      zodInputSchema: z.object({ query: z.string() }),
      riskTier: RiskTier.T0,
      permissionCode: "event.read",
      execute: async () => ({ events: [] }),
    });

    // Mock principal with only event.read permission (no event.create)
    const principal: SessionPrincipal = {
      userId: "user-1",
      universityId: "11111111-1111-4111-a111-111111111111",
      membershipId: "22222222-2222-4222-a222-222222222222",
      sessionId: "session-1",
      fullName: "Student User",
      email: "student@univ.edu",
      isSuperAdmin: false,
      universitySlug: "univ",
      membershipStatus: "ACTIVE" as any,
      roles: ["STUDENT"],
      permissions: ["event.read"],
      permissionSet: new Set(["event.read"]),
      clubMemberships: [],
      teamMemberIds: [],
      teamIds: [],
      delegations: [],
      hasPermission: (perm: string) => perm === "event.read",
      hasAnyPermission: (perms: string[]) => perms.includes("event.read"),
      hasAllPermissions: (perms: string[]) => perms.every((p) => p === "event.read"),
      hasRole: (role: string) => role === "STUDENT",
      isClubAdmin: () => false,
      isTeamMember: () => false,
      isDelegateFor: () => false,
    };

    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["planner"],
              intent: "Search and create events",
              needsClarification: false,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({
      llmGateway: mockGateway,
      toolRegistry: customToolRegistry,
    });

    const result = await router.route({
      message: "Manage events",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: {
        ...defaultContext,
        principal,
      },
    });

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      expect(result.toolNames).toContain("search_events");
      // create_event must be prefiltered because principal lacks event.create
      expect(result.toolNames).not.toContain("create_event");
      expect(result.diagnostics.excludedTools?.some((e) => e.includes("missing permission: event.create"))).toBe(true);
    }
  });

  it("preserves riskTier, description, and parameters schema on LLM tool declarations", async () => {
    const customToolRegistry = new ToolRegistry();
    customToolRegistry.register({
      name: "check_venue_availability",
      specialist: "logistics",
      description: "Inspect availability of a university venue for timeslot",
      zodInputSchema: z.object({
        venueId: z.string().uuid().describe("UUID of venue"),
        startTime: z.string().datetime().describe("ISO start time"),
        endTime: z.string().datetime().describe("ISO end time"),
      }),
      riskTier: RiskTier.T0,
      execute: async () => ({ isAvailable: true }),
    });

    const mockGateway = new MockLlmGateway({
      turns: [
        {
          response: {
            text: JSON.stringify({
              specialistIds: ["logistics"],
              intent: "Check venue",
              needsClarification: false,
            }),
          },
        },
      ],
    });

    const router = new IntentRouter({
      llmGateway: mockGateway,
      toolRegistry: customToolRegistry,
    });

    const result = await router.route({
      message: "Check venue",
      conversationId: "33333333-3333-4333-a333-333333333333",
      context: defaultContext,
    });

    expect(result.status).toBe("routed");
    if (result.status === "routed") {
      const decl = result.toolDeclarations.find((d) => d.name === "check_venue_availability");
      expect(decl).toBeDefined();
      expect(decl?.description).toBe("Inspect availability of a university venue for timeslot");
      expect(decl?.riskTier).toBe(RiskTier.T0);
      expect(decl?.parameters.type).toBe("object");
      expect(decl?.parameters.properties).toHaveProperty("venueId");
      expect(decl?.parameters.properties).toHaveProperty("startTime");
    }
  });
});
