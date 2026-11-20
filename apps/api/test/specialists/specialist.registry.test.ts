import { describe, it, expect } from "vitest";
import {
  specialistRegistry,
  SpecialistRegistry,
  SPECIALIST_CONFIGS,
  type SpecialistId,
} from "../../src/specialists/specialist.registry";
import { SpecialistConfigSchema } from "../../src/specialists/specialist.types";
import { SHARED_GLOBAL_INSTRUCTIONS } from "../../src/specialists/prompts/shared.instructions";

describe("SpecialistRegistry (Prompt 43)", () => {
  const CANONICAL_IDS: SpecialistId[] = [
    "planner",
    "governance",
    "work",
    "finance",
    "logistics",
    "audience",
    "liveops",
    "postevent",
    "admin",
  ];

  it("registers exactly nine canonical specialists", () => {
    const list = specialistRegistry.list();
    expect(list).toHaveLength(9);
    expect(Object.keys(SPECIALIST_CONFIGS)).toHaveLength(9);

    const ids = list.map((c) => c.id);
    for (const expectedId of CANONICAL_IDS) {
      expect(ids).toContain(expectedId);
    }
  });

  it("maps each specialist to its exact owned modules", () => {
    const expectedModules: Record<SpecialistId, string[]> = {
      planner: ["03"],
      governance: ["04"],
      work: ["05"],
      finance: ["06"],
      logistics: ["07"],
      audience: ["08", "09"],
      liveops: ["10", "11"],
      postevent: ["12"],
      admin: ["01", "02", "13", "14"],
    };

    for (const [id, modules] of Object.entries(expectedModules)) {
      const config = specialistRegistry.get(id as SpecialistId);
      expect(config.modules).toEqual(modules);
    }
  });

  it("passes runtime Zod schema validation for all registered configs", () => {
    for (const config of specialistRegistry.list()) {
      const parsed = SpecialistConfigSchema.safeParse(config);
      expect(parsed.success).toBe(true);
      expect(config.version).toBe("1.0.0");
      expect(config.toolNames.length).toBeGreaterThan(0);
      expect(config.systemInstructions.length).toBeGreaterThan(100);
    }
  });

  it("provides immutable configuration objects", () => {
    const planner = specialistRegistry.get("planner");
    expect(Object.isFrozen(planner)).toBe(true);

    // Attempting to modify properties on frozen object should fail in strict mode or not persist
    expect(() => {
      // @ts-expect-error mutating frozen object
      planner.name = "Mutated Name";
    }).toThrow();

    const freshlyRetrieved = specialistRegistry.get("planner");
    expect(freshlyRetrieved.name).toBe("Event Planning Specialist");
  });

  it("throws a descriptive error when looking up an unknown specialist ID", () => {
    expect(() => {
      // @ts-expect-error testing invalid ID
      specialistRegistry.get("unknown_specialist");
    }).toThrow(/Specialist with ID 'unknown_specialist' not found in SpecialistRegistry/);
  });

  it("correctly identifies existing vs non-existing specialists with has()", () => {
    expect(specialistRegistry.has("planner")).toBe(true);
    expect(specialistRegistry.has("governance")).toBe(true);
    expect(specialistRegistry.has("admin")).toBe(true);
    expect(specialistRegistry.has("nonexistent")).toBe(false);
    expect(specialistRegistry.has("")).toBe(false);
  });

  it("generates effective system instructions combining shared foundation and domain rules", () => {
    for (const id of CANONICAL_IDS) {
      const effective = specialistRegistry.getEffectiveInstructions(id);
      expect(effective).toContain(SHARED_GLOBAL_INSTRUCTIONS);
      expect(effective).toContain("SPECIALIST DOMAIN INSTRUCTIONS");
      expect(effective).toContain(specialistRegistry.get(id).name.toUpperCase());
      expect(effective).toContain(specialistRegistry.get(id).systemInstructions);
    }
  });

  it("produces lightweight summaries for IntentRouter (Prompt 44)", () => {
    const summary = specialistRegistry.getSummary("finance");
    expect(summary).toEqual({
      id: "finance",
      name: "Finance & Sponsorship Specialist",
      description: expect.any(String),
      modules: ["06"],
      capabilityTags: expect.arrayContaining(["finance", "budgets", "expenses"]),
      toolCount: specialistRegistry.get("finance").toolNames.length,
    });

    const allSummaries = specialistRegistry.listSummaries();
    expect(allSummaries).toHaveLength(9);
    for (const s of allSummaries) {
      expect(s.toolCount).toBeGreaterThan(0);
      expect(s.capabilityTags.length).toBeGreaterThan(0);
    }
  });

  it("allows instantiation of standalone SpecialistRegistry instances", () => {
    const customRegistry = new SpecialistRegistry();
    expect(customRegistry.list()).toHaveLength(9);
    expect(customRegistry.get("logistics").name).toBe("Venue & Logistics Specialist");
  });
});

