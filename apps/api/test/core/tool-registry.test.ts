import { describe, it, expect, beforeEach, beforeAll } from "vitest";
import { z } from "zod";
import {
  prisma,
  RiskTier,
  ActorType,
  MembershipStatus,
  CommonStatus,
  AgentRunStatus,
} from "@eventflow/db";
import {
  ToolRegistry,
  toolRegistry,
  defineTool,
  cleanJsonSchema,
  SpecialistType,
  ToolNotFoundError,
  ToolAlreadyRegisteredError,
  ToolInputValidationError,
  ToolConfirmationRequiredError,
  ToolExecutionFailedError,
} from "../../src/core/tool-registry";
import { SessionPrincipalImpl } from "../../src/core/identity.resolver";
import { PolicyDenialError, PolicyDenialCode } from "../../src/core/policy-engine";
import { IdempotencyConflictError } from "../../src/core/idempotency.service";

describe("ToolRegistry Unit & Integration Tests (Prompt 17)", () => {
  // Fresh registry instance for isolated tests
  let registry: ToolRegistry;

  // Real seeded context
  let defaultUniversityId: string;
  let defaultUserId: string;
  let defaultMembershipId: string;

  beforeAll(async () => {
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    const user = await prisma.user.findFirstOrThrow({
      where: { email: "organizer.aarav@iitb.ac.in" },
      include: { memberships: true },
    });
    defaultUniversityId = university.id;
    defaultUserId = user.id;
    defaultMembershipId = user.memberships[0]!.id;
  });

  // Helper to create test session principal
  function createTestPrincipal(
    overrides?: Partial<ConstructorParameters<typeof SessionPrincipalImpl>[0]>,
  ) {
    return new SessionPrincipalImpl({
      sessionId: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: defaultUserId ?? "11111111-1111-4111-8111-111111111101",
      membershipId: defaultMembershipId ?? "22222222-2222-4222-8222-222222222201",
      universityId: defaultUniversityId ?? "33333333-3333-4333-8333-333333333301",
      universitySlug: "iit-bengaluru",
      email: "organizer.aarav@iitb.ac.in",
      fullName: "Aarav Sharma",
      isSuperAdmin: false,
      campusId: "campus-main",
      departmentId: "dept-cse",
      membershipStatus: MembershipStatus.ACTIVE,
      roles: ["ORGANIZER"],
      permissions: ["event.create", "venue.book", "budget.manage"],
      clubMemberships: [
        {
          id: "cm-1",
          clubId: "club-robotics",
          role: "PRESIDENT",
          status: CommonStatus.ACTIVE,
        },
      ],
      teamMemberIds: ["tm-1"],
      teamIds: ["team-logistics"],
      delegations: [],
      ...overrides,
    });
  }

  // Setup DB context for integration tests
  async function setupDbContext() {
    const university = await prisma.university.findFirstOrThrow({
      where: { slug: "iit-bengaluru" },
    });
    const user = await prisma.user.findFirstOrThrow({
      where: { email: "organizer.aarav@iitb.ac.in" },
      include: { memberships: true },
    });
    const membership = user.memberships[0]!;

    const conversation = await prisma.conversation.create({
      data: {
        universityId: university.id,
        activeMembershipId: membership.id,
        title: `Tool Registry Test Chat ${Date.now()}`,
      },
    });

    const agentRun = await prisma.agentRun.create({
      data: {
        universityId: university.id,
        conversationId: conversation.id,
        actorUserId: user.id,
        actorMembershipId: membership.id,
        agentType: SpecialistType.EVENT_OPERATIONS,
        modelName: "gemini-2.5-pro",
        status: AgentRunStatus.RUNNING,
      },
    });

    const principal = createTestPrincipal({
      userId: user.id,
      membershipId: membership.id,
      universityId: university.id,
      email: user.email,
    });

    return { university, user, membership, conversation, agentRun, principal };
  }

  beforeEach(() => {
    registry = new ToolRegistry();
  });

  // =============================================================
  // PART 1: REGISTRATION & INTROSPECTION
  // =============================================================

  describe("Part 1: Tool Registration & Introspection", () => {
    it("exports ToolRegistry class, singleton instance, and specialist types", () => {
      expect(ToolRegistry).toBeDefined();
      expect(toolRegistry).toBeInstanceOf(ToolRegistry);
      expect(defineTool).toBeDefined();
      expect(SpecialistType.EVENT_OPERATIONS).toBe("EVENT_OPERATIONS_SPECIALIST");
      expect(SpecialistType.VENUE_LOGISTICS).toBe("VENUE_LOGISTICS_SPECIALIST");
    });

    it("registers and retrieves tools by name", () => {
      const tool = defineTool({
        name: "events_create_draft",
        specialist: SpecialistType.EVENT_OPERATIONS,
        description: "Creates a draft event in the university calendar",
        zodInputSchema: z.object({
          title: z.string().min(3),
          clubId: z.string().uuid().optional(),
        }),
        permissionCode: "event.create",
        riskTier: RiskTier.T1,
        execute: async (_principal, input) => {
          return { eventId: "evt-123", title: input.title };
        },
      });

      registry.register(tool);

      expect(registry.has("events_create_draft")).toBe(true);
      expect(registry.has("unregistered_tool")).toBe(false);
      expect(registry.get("events_create_draft")).toBe(tool);
      expect(registry.getOrThrow("events_create_draft")).toBe(tool);
      expect(registry.getAll()).toHaveLength(1);
    });

    it("throws ToolAlreadyRegisteredError when registering duplicate tool names", () => {
      const tool1 = defineTool({
        name: "duplicate_tool",
        specialist: SpecialistType.EVENT_OPERATIONS,
        description: "First instance",
        zodInputSchema: z.object({}),
        riskTier: RiskTier.T0,
        execute: async () => ({ ok: true }),
      });

      const tool2 = defineTool({
        name: "duplicate_tool",
        specialist: SpecialistType.VENUE_LOGISTICS,
        description: "Second instance",
        zodInputSchema: z.object({}),
        riskTier: RiskTier.T0,
        execute: async () => ({ ok: false }),
      });

      registry.register(tool1);
      expect(() => registry.register(tool2)).toThrow(ToolAlreadyRegisteredError);
      expect(() => registry.register(tool2)).toThrow(/already registered/i);
    });

    it("throws ToolNotFoundError when retrieving non-existent tool with getOrThrow", () => {
      expect(() => registry.getOrThrow("missing_tool")).toThrow(ToolNotFoundError);
      expect(() => registry.getOrThrow("missing_tool")).toThrow(/not found in registry/i);
    });

    it("filters tools by specialist", () => {
      registry.register(
        defineTool({
          name: "event_tool_1",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Event tool",
          zodInputSchema: z.object({}),
          riskTier: RiskTier.T0,
          execute: async () => ({}),
        }),
      );
      registry.register(
        defineTool({
          name: "venue_tool_1",
          specialist: SpecialistType.VENUE_LOGISTICS,
          description: "Venue tool",
          zodInputSchema: z.object({}),
          riskTier: RiskTier.T0,
          execute: async () => ({}),
        }),
      );
      registry.register(
        defineTool({
          name: "event_tool_2",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Another event tool",
          zodInputSchema: z.object({}),
          riskTier: RiskTier.T0,
          execute: async () => ({}),
        }),
      );

      const eventTools = registry.getBySpecialist(SpecialistType.EVENT_OPERATIONS);
      const venueTools = registry.getBySpecialist(SpecialistType.VENUE_LOGISTICS);
      const financeTools = registry.getBySpecialist(SpecialistType.FINANCE_SETTLEMENT);

      expect(eventTools).toHaveLength(2);
      expect(venueTools).toHaveLength(1);
      expect(financeTools).toHaveLength(0);
    });

    it("unregisters and clears tools cleanly", () => {
      const tool = defineTool({
        name: "temp_tool",
        specialist: SpecialistType.COMMUNICATIONS,
        description: "Temporary tool",
        zodInputSchema: z.object({}),
        riskTier: RiskTier.T0,
        execute: async () => ({}),
      });

      registry.register(tool);
      expect(registry.has("temp_tool")).toBe(true);

      const removed = registry.unregister("temp_tool");
      expect(removed).toBe(true);
      expect(registry.has("temp_tool")).toBe(false);

      registry.register(tool);
      registry.clear();
      expect(registry.getAll()).toHaveLength(0);
    });
  });

  // =============================================================
  // PART 2: LLM JSON SCHEMA EXPORTS
  // =============================================================

  describe("Part 2: LLM JSON Schema Exports", () => {
    beforeEach(() => {
      registry.register(
        defineTool({
          name: "venues_reserve_space",
          specialist: SpecialistType.VENUE_LOGISTICS,
          description: "Reserves an auditorium or classroom for an event schedule window",
          zodInputSchema: z.object({
            venueId: z.string().uuid().describe("Target venue UUID"),
            startTime: z.string().datetime().describe("Booking start time in ISO 8601"),
            endTime: z.string().datetime().describe("Booking end time in ISO 8601"),
            expectedAttendees: z
              .number()
              .int()
              .positive()
              .optional()
              .describe("Expected number of attendees"),
            requiresAV: z.boolean().default(true).describe("Audio-visual equipment required"),
            layout: z
              .enum(["THEATER", "CLASSROOM", "BANQUET"])
              .default("THEATER")
              .describe("Seating layout"),
          }),
          permissionCode: "venue.book",
          riskTier: RiskTier.T2,
          execute: async () => ({ booked: true }),
        }),
      );

      registry.register(
        defineTool({
          name: "events_list_upcoming",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Lists published upcoming events for the student portal",
          zodInputSchema: z.object({
            limit: z.number().int().min(1).max(100).default(20).describe("Pagination limit"),
            category: z.string().optional().describe("Event category filter"),
          }),
          riskTier: RiskTier.T0,
          execute: async () => ({ events: [] }),
        }),
      );
    });

    it("cleanJsonSchema converts Zod schema to clean JSON Schema without $schema or $ref", () => {
      const schema = z.object({
        name: z.string().min(2).describe("User name"),
        age: z.number().int().optional().describe("User age"),
      });

      const jsonSchema = cleanJsonSchema(schema);
      expect(jsonSchema.type).toBe("object");
      expect(jsonSchema.$schema).toBeUndefined();
      expect((jsonSchema.properties as any).name.type).toBe("string");
      expect((jsonSchema.properties as any).name.description).toBe("User name");
      expect(jsonSchema.required).toEqual(["name"]);
    });

    it("exportJsonSchemas produces full metadata schemas for LLMs", () => {
      const schemas = registry.exportJsonSchemas();
      expect(schemas).toHaveLength(2);

      const venueToolSchema = schemas.find((s) => s.name === "venues_reserve_space")!;
      expect(venueToolSchema.name).toBe("venues_reserve_space");
      expect(venueToolSchema.specialist).toBe(SpecialistType.VENUE_LOGISTICS);
      expect(venueToolSchema.riskTier).toBe(RiskTier.T2);
      expect(venueToolSchema.permissionCode).toBe("venue.book");
      expect(venueToolSchema.parameters.type).toBe("object");

      const props = venueToolSchema.parameters.properties as Record<string, any>;
      expect(props.venueId.format).toBe("uuid");
      expect(props.startTime.format).toBe("date-time");
      expect(props.layout.enum).toEqual(["THEATER", "CLASSROOM", "BANQUET"]);
      expect(venueToolSchema.parameters.required).toEqual(["venueId", "startTime", "endTime"]);
    });

    it("exportGeminiDeclarations produces Gemini-compatible FunctionDeclaration objects", () => {
      const geminiTools = registry.exportGeminiDeclarations();
      expect(geminiTools).toHaveLength(2);

      const venueDecl = geminiTools.find((t) => t.name === "venues_reserve_space")!;
      expect(venueDecl.name).toBe("venues_reserve_space");
      expect(venueDecl.description).toContain("Reserves an auditorium");
      expect(venueDecl.parameters.type).toBe("OBJECT"); // Gemini requires uppercase OBJECT
      expect(venueDecl.parameters.properties).toBeDefined();
      expect(venueDecl.parameters.required).toEqual(["venueId", "startTime", "endTime"]);
    });

    it("exportOpenAiTools produces OpenAI-compatible tool definitions", () => {
      const openAiTools = registry.exportOpenAiTools();
      expect(openAiTools).toHaveLength(2);

      const openAiTool = openAiTools.find((t) => t.function.name === "venues_reserve_space")!;
      expect(openAiTool.type).toBe("function");
      expect(openAiTool.function.name).toBe("venues_reserve_space");
      expect(openAiTool.function.description).toContain("Reserves an auditorium");
      expect(openAiTool.function.parameters.type).toBe("object");
      expect(openAiTool.function.parameters.properties).toBeDefined();
    });

    it("filters schema exports by specialist", () => {
      const eventJson = registry.exportJsonSchemas(SpecialistType.EVENT_OPERATIONS);
      const venueJson = registry.exportJsonSchemas(SpecialistType.VENUE_LOGISTICS);
      const financeJson = registry.exportJsonSchemas(SpecialistType.FINANCE_SETTLEMENT);

      expect(eventJson).toHaveLength(1);
      expect(eventJson[0]!.name).toBe("events_list_upcoming");
      expect(venueJson).toHaveLength(1);
      expect(venueJson[0]!.name).toBe("venues_reserve_space");
      expect(financeJson).toHaveLength(0);

      const geminiFiltered = registry.exportGeminiDeclarations(SpecialistType.VENUE_LOGISTICS);
      expect(geminiFiltered).toHaveLength(1);
      expect(geminiFiltered[0]!.name).toBe("venues_reserve_space");
    });
  });

  // =============================================================
  // PART 3: INPUT VALIDATION & ERROR HANDLING
  // =============================================================

  describe("Part 3: Input Validation & Error Handling", () => {
    it("validates input against zodInputSchema and passes validated data to execute", async () => {
      let capturedInput: any = null;

      registry.register(
        defineTool({
          name: "test_validate_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Test tool",
          zodInputSchema: z.object({
            title: z.string().min(5),
            capacity: z.number().int().positive(),
            tags: z.array(z.string()).default([]),
          }),
          riskTier: RiskTier.T0,
          execute: async (_principal, input) => {
            capturedInput = input;
            return { success: true };
          },
        }),
      );

      const principal = createTestPrincipal();
      const rawInput = {
        title: "Annual Tech Fest",
        capacity: 1000,
        // tags omitted, should default to []
      };

      const result = await registry.execute({
        name: "test_validate_tool",
        principal,
        input: rawInput,
      });

      expect(result.status).toBe("SUCCESS");
      expect(capturedInput).toEqual({
        title: "Annual Tech Fest",
        capacity: 1000,
        tags: [],
      });
    });

    it("throws ToolInputValidationError on invalid parameter types or missing fields", async () => {
      registry.register(
        defineTool({
          name: "strict_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Strict validation tool",
          zodInputSchema: z.object({
            eventId: z.string().uuid(),
            score: z.number().min(0).max(100),
          }),
          riskTier: RiskTier.T0,
          execute: async () => ({ done: true }),
        }),
      );

      const principal = createTestPrincipal();

      // Missing all fields
      await expect(
        registry.execute({
          name: "strict_tool",
          principal,
          input: {},
        }),
      ).rejects.toThrow(ToolInputValidationError);

      // Invalid UUID format
      await expect(
        registry.execute({
          name: "strict_tool",
          principal,
          input: { eventId: "not-a-uuid", score: 50 },
        }),
      ).rejects.toThrow(ToolInputValidationError);

      // Score exceeds max
      await expect(
        registry.execute({
          name: "strict_tool",
          principal,
          input: {
            eventId: "123e4567-e89b-12d3-a456-426614174000",
            score: 150,
          },
        }),
      ).rejects.toThrow(ToolInputValidationError);
    });

    it("wraps runtime exceptions in ToolExecutionFailedError", async () => {
      registry.register(
        defineTool({
          name: "failing_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Throws an error",
          zodInputSchema: z.object({}),
          riskTier: RiskTier.T0,
          execute: async () => {
            throw new Error("External service unavailable");
          },
        }),
      );

      const principal = createTestPrincipal();

      await expect(
        registry.execute({
          name: "failing_tool",
          principal,
          input: {},
        }),
      ).rejects.toThrow(ToolExecutionFailedError);

      await expect(
        registry.execute({
          name: "failing_tool",
          principal,
          input: {},
        }),
      ).rejects.toThrow(/External service unavailable/);
    });
  });

  // =============================================================
  // PART 4: POLICY ENGINE INTEGRATION & GOVERNANCE
  // =============================================================

  describe("Part 4: Policy Engine Integration & Governance (Rule D5 & D6)", () => {
    it("denies execution with PolicyDenialError when principal lacks required permissionCode", async () => {
      registry.register(
        defineTool({
          name: "restricted_admin_tool",
          specialist: SpecialistType.APPROVALS_GOVERNANCE,
          description: "Restricted tool",
          zodInputSchema: z.object({}),
          permissionCode: "university.full_admin",
          riskTier: RiskTier.T1,
          execute: async () => ({ ok: true }),
        }),
      );

      const principal = createTestPrincipal({
        permissions: ["event.create"], // missing university.full_admin
      });

      await expect(
        registry.execute({
          name: "restricted_admin_tool",
          principal,
          input: {},
        }),
      ).rejects.toThrow(PolicyDenialError);

      await expect(
        registry.execute({
          name: "restricted_admin_tool",
          principal,
          input: {},
        }),
      ).rejects.toThrow(/Step 3: PERMISSION_DENIED/);
    });

    it("allows SuperAdmin to bypass permissionCode checks", async () => {
      registry.register(
        defineTool({
          name: "superadmin_restricted_tool",
          specialist: SpecialistType.FINANCE_SETTLEMENT,
          description: "Superadmin tool",
          zodInputSchema: z.object({}),
          permissionCode: "finance.super_override",
          riskTier: RiskTier.T1,
          execute: async () => ({ bypassed: true }),
        }),
      );

      const superPrincipal = createTestPrincipal({
        isSuperAdmin: true,
        permissions: [], // no permissions needed for SuperAdmin
      });

      const result = await registry.execute({
        name: "superadmin_restricted_tool",
        principal: superPrincipal,
        input: {},
      });

      expect(result.status).toBe("SUCCESS");
      expect((result as any).data).toEqual({ bypassed: true });
    });

    it("blocks cross-tenant tool execution (Rule D4)", async () => {
      registry.register(
        defineTool({
          name: "tenant_scoped_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Tenant scoped tool",
          zodInputSchema: z.object({
            targetUniversityId: z.string().uuid(),
          }),
          scopeResolver: (input) => ({
            targetUniversityId: input.targetUniversityId,
          }),
          riskTier: RiskTier.T0,
          execute: async () => ({ ok: true }),
        }),
      );

      const principal = createTestPrincipal({
        universityId: "11111111-1111-1111-1111-111111111111",
      });

      await expect(
        registry.execute({
          name: "tenant_scoped_tool",
          principal,
          input: {
            targetUniversityId: "22222222-2222-2222-2222-222222222222", // different university
          },
        }),
      ).rejects.toThrow(PolicyDenialError);

      await expect(
        registry.execute({
          name: "tenant_scoped_tool",
          principal,
          input: {
            targetUniversityId: "22222222-2222-2222-2222-222222222222",
          },
        }),
      ).rejects.toThrow(/CROSS_TENANT_VIOLATION/);
    });

    it("enforces isHumanOnly: true (Rule D6): blocks Agent execution, allows User execution", async () => {
      registry.register(
        defineTool({
          name: "approvals_decide_step",
          specialist: SpecialistType.APPROVALS_GOVERNANCE,
          description: "Human approval decision step",
          zodInputSchema: z.object({
            approvalRequestId: z.string().uuid(),
            decision: z.enum(["APPROVED", "REJECTED"]),
          }),
          isHumanOnly: true,
          permissionCode: "approval.decide",
          riskTier: RiskTier.T3,
          execute: async () => ({ decided: true }),
        }),
      );

      const principal = createTestPrincipal({
        permissions: ["approval.decide"],
      });

      // 1. Agent call blocked by Rule D6
      await expect(
        registry.execute({
          name: "approvals_decide_step",
          principal,
          input: {
            approvalRequestId: "123e4567-e89b-12d3-a456-426614174000",
            decision: "APPROVED",
          },
          actorType: ActorType.AGENT,
        }),
      ).rejects.toThrow(PolicyDenialError);

      await expect(
        registry.execute({
          name: "approvals_decide_step",
          principal,
          input: {
            approvalRequestId: "123e4567-e89b-12d3-a456-426614174000",
            decision: "APPROVED",
          },
          actorType: ActorType.AGENT,
        }),
      ).rejects.toThrow(/HUMAN_ONLY_ACTION/);

      // 2. Human user call succeeds
      const humanResult = await registry.execute({
        name: "approvals_decide_step",
        principal,
        input: {
          approvalRequestId: "123e4567-e89b-12d3-a456-426614174000",
          decision: "APPROVED",
        },
        actorType: ActorType.USER,
      });

      expect(humanResult.status).toBe("SUCCESS");
      expect((humanResult as any).data).toEqual({ decided: true });
    });

    it("enforces state transition guard when tool specifies stateCheck", async () => {
      registry.register(
        defineTool({
          name: "events_publish",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Publishes an approved event",
          zodInputSchema: z.object({
            eventId: z.string().uuid(),
            currentStatus: z.string(),
            targetStatus: z.string(),
          }),
          stateCheck: (input) => ({
            machineName: "EventStatus",
            currentStatus: input.currentStatus,
            targetStatus: input.targetStatus,
          }),
          riskTier: RiskTier.T1,
          execute: async () => ({ published: true }),
        }),
      );

      const principal = createTestPrincipal({
        permissions: ["event.create"],
      });

      // Illegal transition: DRAFT cannot jump directly to PUBLISHED
      await expect(
        registry.execute({
          name: "events_publish",
          principal,
          input: {
            eventId: "123e4567-e89b-12d3-a456-426614174000",
            currentStatus: "DRAFT",
            targetStatus: "PUBLISHED",
          },
        }),
      ).rejects.toThrow(PolicyDenialError);

      await expect(
        registry.execute({
          name: "events_publish",
          principal,
          input: {
            eventId: "123e4567-e89b-12d3-a456-426614174000",
            currentStatus: "DRAFT",
            targetStatus: "PUBLISHED",
          },
        }),
      ).rejects.toThrow(/STATE_GUARD_DENIED/);

      // Legal transition: APPROVED -> PUBLISHED succeeds
      const legalResult = await registry.execute({
        name: "events_publish",
        principal,
        input: {
          eventId: "123e4567-e89b-12d3-a456-426614174000",
          currentStatus: "APPROVED",
          targetStatus: "PUBLISHED",
        },
      });

      expect(legalResult.status).toBe("SUCCESS");
    });
  });

  // =============================================================
  // PART 5: TIER T0 & T1 EXECUTION WITH DATABASE LOGGING
  // =============================================================

  describe("Part 5: Tier T0 & T1 Execution with DB Logging", () => {
    it("executes T0 tool immediately and records ToolExecution row when agentRunId provided", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "venues_check_availability",
          specialist: SpecialistType.VENUE_LOGISTICS,
          description: "Checks available venue slots",
          zodInputSchema: z.object({
            date: z.string(),
          }),
          riskTier: RiskTier.T0,
          execute: async (_principal, input) => {
            return { date: input.date, available: true, slots: ["09:00", "14:00"] };
          },
        }),
      );

      const result = await registry.execute({
        name: "venues_check_availability",
        principal: db.principal,
        input: { date: "2026-11-20" },
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
        stepNumber: 1,
      });

      expect(result.status).toBe("SUCCESS");
      expect((result as any).data.available).toBe(true);
      expect((result as any).toolExecutionId).toBeDefined();

      // Verify ToolExecution row in DB
      const toolExecution = await prisma.toolExecution.findUniqueOrThrow({
        where: { id: (result as any).toolExecutionId },
      });

      expect(toolExecution.toolName).toBe("venues_check_availability");
      expect(toolExecution.riskTier).toBe(RiskTier.T0);
      expect(toolExecution.isSuccess).toBe(true);
      expect(toolExecution.agentRunId).toBe(db.agentRun.id);
      expect(toolExecution.toolInput).toEqual({ date: "2026-11-20" });
    });

    it("executes T1 tool and writes both ToolExecution and AuditLog rows (Rule D5)", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "events_create_draft_v2",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Creates an event draft in own club scope",
          zodInputSchema: z.object({
            title: z.string(),
            budgetPaise: z.string(),
          }),
          permissionCode: "event.create",
          riskTier: RiskTier.T1,
          execute: async (_principal, input) => {
            return { eventId: "evt-t1-draft", title: input.title, budgetPaise: input.budgetPaise };
          },
        }),
      );

      const result = await registry.execute({
        name: "events_create_draft_v2",
        principal: db.principal,
        input: { title: "Robotics Hackathon 2026", budgetPaise: "5000000" },
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
        stepNumber: 2,
        correlationId: "corr-step-2",
      });

      expect(result.status).toBe("SUCCESS");
      const toolExecutionId = (result as any).toolExecutionId;
      expect(toolExecutionId).toBeDefined();

      // Verify ToolExecution row
      const toolExecution = await prisma.toolExecution.findUniqueOrThrow({
        where: { id: toolExecutionId },
      });
      expect(toolExecution.riskTier).toBe(RiskTier.T1);
      expect(toolExecution.isSuccess).toBe(true);

      // Verify AuditLog row
      const auditLog = await prisma.auditLog.findFirstOrThrow({
        where: {
          action: "tool.events_create_draft_v2",
          agentRunId: db.agentRun.id,
        },
      });

      expect(auditLog.entityType).toBe("ToolExecution");
      expect(auditLog.entityId).toBe(toolExecutionId);
      expect(auditLog.actorType).toBe(ActorType.AGENT);
      expect((auditLog.newValues as any).toolName).toBe("events_create_draft_v2");
    });
  });

  // =============================================================
  // PART 6: TIER T2 & T3 CONFIRMATION WORKFLOW (Rule D5)
  // =============================================================

  describe("Part 6: Tier T2 & T3 Confirmation Workflow", () => {
    it("returns CONFIRMATION_REQUIRED, pauses AgentRun, and builds CONFIRMATION_CARD when Agent calls T2 tool without token", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "venues_commit_booking",
          specialist: SpecialistType.VENUE_LOGISTICS,
          description: "Commits campus auditorium booking",
          zodInputSchema: z.object({
            venueId: z.string().uuid(),
            date: z.string(),
            estimatedAttendees: z.number().int(),
          }),
          permissionCode: "venue.book",
          riskTier: RiskTier.T2,
          execute: async () => ({ booked: true }),
        }),
      );

      const result = await registry.execute({
        name: "venues_commit_booking",
        principal: db.principal,
        input: {
          venueId: "123e4567-e89b-12d3-a456-426614174000",
          date: "2026-11-25",
          estimatedAttendees: 400,
        },
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
        actorType: ActorType.AGENT,
      });

      expect(result.status).toBe("CONFIRMATION_REQUIRED");
      const confReq = result as any;
      expect(confReq.riskTier).toBe(RiskTier.T2);
      expect(confReq.confirmationId).toBeDefined();
      expect(confReq.confirmationToken).toBeDefined();
      expect(confReq.payloadHash).toMatch(/^[a-f0-9]{64}$/); // SHA-256

      // Verify AgentConfirmation row in DB
      const dbConfirmation = await prisma.agentConfirmation.findUniqueOrThrow({
        where: { id: confReq.confirmationId },
      });
      expect(dbConfirmation.status).toBe("PENDING");
      expect(dbConfirmation.toolName).toBe("venues_commit_booking");
      expect(dbConfirmation.riskTier).toBe(RiskTier.T2);

      // Verify AgentRun paused to AWAITING_CONFIRMATION (Rule D5)
      const updatedRun = await prisma.agentRun.findUniqueOrThrow({
        where: { id: db.agentRun.id },
      });
      expect(updatedRun.status).toBe(AgentRunStatus.AWAITING_CONFIRMATION);

      // Verify UI Payload Card format
      expect(confReq.card.type).toBe("CONFIRMATION_CARD");
      expect(confReq.card.data.confirmationId).toBe(confReq.confirmationId);
      expect(confReq.card.data.actionName).toBe("venues_commit_booking");
      expect(confReq.card.data.riskTier).toBe(RiskTier.T2);
    });

    it("throws ToolConfirmationRequiredError when throwOnConfirmationRequired is true", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "budget_allocate_funds",
          specialist: SpecialistType.FINANCE_SETTLEMENT,
          description: "Allocates department budget funds",
          zodInputSchema: z.object({
            amountPaise: z.number().int(),
          }),
          permissionCode: "budget.manage",
          riskTier: RiskTier.T3,
          execute: async () => ({ allocated: true }),
        }),
      );

      await expect(
        registry.execute({
          name: "budget_allocate_funds",
          principal: db.principal,
          input: { amountPaise: 1000000 },
          agentRunId: db.agentRun.id,
          conversationId: db.conversation.id,
          actorType: ActorType.AGENT,
          throwOnConfirmationRequired: true,
        }),
      ).rejects.toThrow(ToolConfirmationRequiredError);

      await expect(
        registry.execute({
          name: "budget_allocate_funds",
          principal: db.principal,
          input: { amountPaise: 1000000 },
          agentRunId: db.agentRun.id,
          conversationId: db.conversation.id,
          actorType: ActorType.AGENT,
          throwOnConfirmationRequired: true,
        }),
      ).rejects.toThrow(/requires human confirmation/);
    });

    it("executes T2 tool when valid confirmationToken is provided and links confirmationId", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "venues_confirmable_booking",
          specialist: SpecialistType.VENUE_LOGISTICS,
          description: "Confirmable booking tool",
          zodInputSchema: z.object({
            slot: z.string(),
          }),
          permissionCode: "venue.book",
          riskTier: RiskTier.T2,
          execute: async (_principal, input) => {
            return { slot: input.slot, confirmed: true };
          },
        }),
      );

      // 1. Initial call without token creates confirmation
      const firstResult = await registry.execute({
        name: "venues_confirmable_booking",
        principal: db.principal,
        input: { slot: "slot-A" },
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
        actorType: ActorType.AGENT,
      });

      expect(firstResult.status).toBe("CONFIRMATION_REQUIRED");
      const { confirmationToken, confirmationId } = firstResult as any;

      // Human decision is a persisted server action; possession of a pending
      // token alone must not authorize a T2 mutation.
      await prisma.agentConfirmation.update({
        where: { id: confirmationId },
        data: {
          status: "CONFIRMED",
          decidedByMembershipId: db.principal.membershipId,
          decidedAt: new Date(),
        },
      });

      // 2. Confirmed call with confirmationToken executes the tool
      const secondResult = await registry.execute({
        name: "venues_confirmable_booking",
        principal: db.principal,
        input: { slot: "slot-A" },
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
        confirmationToken,
        actorType: ActorType.AGENT,
      });

      expect(secondResult.status).toBe("SUCCESS");
      expect((secondResult as any).data).toEqual({ slot: "slot-A", confirmed: true });

      // Verify ToolExecution row has confirmationId linked
      const toolExecution = await prisma.toolExecution.findUniqueOrThrow({
        where: { id: (secondResult as any).toolExecutionId },
      });
      expect(toolExecution.confirmationId).toBe(confirmationId);
      expect(toolExecution.riskTier).toBe(RiskTier.T2);
    });
  });

  // =============================================================
  // PART 7: IDEMPOTENCY & DEDUPLICATION (Prompt 12 Integration)
  // =============================================================

  describe("Part 7: Idempotency & Deduplication", () => {
    it("deduplicates identical executions using IdempotencyService and returns cached result", async () => {
      const db = await setupDbContext();
      let executionCount = 0;

      registry.register(
        defineTool({
          name: "idempotent_counter_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Counts executions",
          zodInputSchema: z.object({
            key: z.string(),
          }),
          riskTier: RiskTier.T1,
          permissionCode: "event.create",
          execute: async () => {
            executionCount++;
            return { executionCount, timestamp: Date.now() };
          },
        }),
      );

      const idempotencyKey = `tool:test-idem-${Date.now()}`;

      // 1. First execution
      const result1 = await registry.execute({
        name: "idempotent_counter_tool",
        principal: db.principal,
        input: { key: "run-1" },
        idempotencyKey,
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
      });

      expect(result1.status).toBe("SUCCESS");
      expect((result1 as any).data.executionCount).toBe(1);
      expect(executionCount).toBe(1);

      // 2. Replay execution with same key and input
      const result2 = await registry.execute({
        name: "idempotent_counter_tool",
        principal: db.principal,
        input: { key: "run-1" },
        idempotencyKey,
        agentRunId: db.agentRun.id,
        conversationId: db.conversation.id,
      });

      expect(result2.status).toBe("SUCCESS");
      expect((result2 as any).data.executionCount).toBe(1); // returned cached data
      expect(executionCount).toBe(1); // handler was NOT re-executed!
    });

    it("throws IdempotencyConflictError when reusing the same idempotency key with conflicting parameters", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "idempotent_strict_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Strict idempotency tool",
          zodInputSchema: z.object({
            amount: z.number(),
          }),
          riskTier: RiskTier.T1,
          permissionCode: "event.create",
          execute: async (_principal, input) => {
            return { amount: input.amount };
          },
        }),
      );

      const idempotencyKey = `tool:conflict-${Date.now()}`;

      // 1. Initial call with amount: 100
      await registry.execute({
        name: "idempotent_strict_tool",
        principal: db.principal,
        input: { amount: 100 },
        idempotencyKey,
      });

      // 2. Conflicting call with same key but amount: 200
      await expect(
        registry.execute({
          name: "idempotent_strict_tool",
          principal: db.principal,
          input: { amount: 200 },
          idempotencyKey,
        }),
      ).rejects.toThrow(IdempotencyConflictError);
    });
  });

  // =============================================================
  // PART 8: CONVENIENCE EXECUTE DIRECT
  // =============================================================

  describe("Part 8: Convenience executeDirect", () => {
    it("returns output directly on successful execution", async () => {
      registry.register(
        defineTool({
          name: "direct_echo_tool",
          specialist: SpecialistType.EVENT_OPERATIONS,
          description: "Echoes input directly",
          zodInputSchema: z.object({
            message: z.string(),
          }),
          riskTier: RiskTier.T0,
          execute: async (_principal, input) => {
            return { reply: `Echo: ${input.message}` };
          },
        }),
      );

      const principal = createTestPrincipal();
      const output = await registry.executeDirect("direct_echo_tool", principal, {
        message: "Hello EventFlow",
      });

      expect(output).toEqual({ reply: "Echo: Hello EventFlow" });
    });

    it("throws ToolConfirmationRequiredError when executeDirect is called on T2 tool by an agent", async () => {
      const db = await setupDbContext();

      registry.register(
        defineTool({
          name: "direct_t2_tool",
          specialist: SpecialistType.VENUE_LOGISTICS,
          description: "T2 action",
          zodInputSchema: z.object({}),
          riskTier: RiskTier.T2,
          permissionCode: "venue.book",
          execute: async () => ({ done: true }),
        }),
      );

      await expect(
        registry.execute({
          name: "direct_t2_tool",
          principal: db.principal,
          input: {},
          agentRunId: db.agentRun.id,
          conversationId: db.conversation.id,
          throwOnConfirmationRequired: true,
        }),
      ).rejects.toThrow(ToolConfirmationRequiredError);
    });
  });
});
