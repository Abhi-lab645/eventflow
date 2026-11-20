import { describe, it, expect } from "vitest";
import { z } from "zod";
import { RiskTier } from "@eventflow/db";
import { ToolRegistry } from "../../src/core/tool-registry";
import { resolveSpecialistTools } from "../../src/specialists/specialist.tool-resolver";
import { specialistRegistry } from "../../src/specialists/specialist.registry";
import type { SpecialistConfig } from "../../src/specialists/specialist.types";

describe("Specialist Tool Resolver (Prompt 43)", () => {
  it("resolves registered tools and segregates missing planned tools (Fail-Closed)", () => {
    const customRegistry = new ToolRegistry();

    // Register 2 out of 4 mock tools
    customRegistry.register({
      name: "search_events",
      specialist: "planner",
      description: "Search active events",
      zodInputSchema: z.object({ query: z.string() }),
      riskTier: RiskTier.T0,
      execute: async () => ({ events: [] }),
    });

    customRegistry.register({
      name: "create_event",
      specialist: "planner",
      description: "Create a draft event",
      zodInputSchema: z.object({ title: z.string(), capacity: z.number().int() }),
      riskTier: RiskTier.T1,
      permissionCode: "event.create",
      execute: async () => ({ id: "evt_123" }),
    });

    const mockConfig: SpecialistConfig = {
      id: "planner",
      name: "Event Planning Specialist",
      description: "Test planner",
      modules: ["03"],
      systemInstructions: "Test instructions",
      toolNames: ["search_events", "create_event", "submit_proposal", "publish_event"],
      version: "1.0.0",
    };

    const resolved = resolveSpecialistTools(mockConfig, customRegistry);

    expect(resolved.specialistId).toBe("planner");
    expect(resolved.effectiveTools).toHaveLength(2);
    expect(resolved.effectiveTools.map((t) => t.name)).toEqual(["search_events", "create_event"]);

    // Missing tools must be safely segregated and NEVER exposed to LLM declarations
    expect(resolved.missingPlannedTools).toHaveLength(2);
    expect(resolved.missingPlannedTools).toEqual(["submit_proposal", "publish_event"]);

    // Provider declarations must only contain the registered effective tools
    expect(resolved.providerDeclarations).toHaveLength(2);
    expect(resolved.providerDeclarations.map((d) => d.name)).toEqual(["search_events", "create_event"]);

    const searchDecl = resolved.providerDeclarations.find((d) => d.name === "search_events")!;
    expect(searchDecl.description).toBe("Search active events");
    expect(searchDecl.riskTier).toBe(RiskTier.T0);
    expect(searchDecl.permissionCode).toBeNull();
    expect(searchDecl.parameters).toBeDefined();
    expect(searchDecl.parameters.type).toBe("object");

    const createDecl = resolved.providerDeclarations.find((d) => d.name === "create_event")!;
    expect(createDecl.riskTier).toBe(RiskTier.T1);
    expect(createDecl.permissionCode).toBe("event.create");
  });

  it("handles empty tool allowlists without errors", () => {
    const customRegistry = new ToolRegistry();
    const mockConfig: SpecialistConfig = {
      id: "admin",
      name: "Admin Specialist",
      description: "Test admin",
      modules: ["01"],
      systemInstructions: "Instructions",
      toolNames: [],
      version: "1.0.0",
    };

    const resolved = resolveSpecialistTools(mockConfig, customRegistry);
    expect(resolved.effectiveTools).toHaveLength(0);
    expect(resolved.missingPlannedTools).toHaveLength(0);
    expect(resolved.providerDeclarations).toHaveLength(0);
  });

  it("integrates seamlessly with specialistRegistry.resolveTools()", () => {
    // Check all 9 specialists against the default ToolRegistry
    for (const config of specialistRegistry.list()) {
      const resolved = specialistRegistry.resolveTools(config.id);

      expect(resolved.specialistId).toBe(config.id);
      expect(Array.isArray(resolved.effectiveTools)).toBe(true);
      expect(Array.isArray(resolved.missingPlannedTools)).toBe(true);
      expect(Array.isArray(resolved.providerDeclarations)).toBe(true);

      // Sum of effective and missing tools must equal total declared toolNames
      expect(resolved.effectiveTools.length + resolved.missingPlannedTools.length).toBe(
        config.toolNames.length,
      );

      // Provider declarations count must strictly match effective tools count
      expect(resolved.providerDeclarations.length).toBe(resolved.effectiveTools.length);

      // Verify each provider declaration has required LLM properties
      for (const decl of resolved.providerDeclarations) {
        expect(typeof decl.name).toBe("string");
        expect(typeof decl.description).toBe("string");
        expect(typeof decl.parameters).toBe("object");
        expect(decl.riskTier).toBeDefined();
      }
    }
  });
});

