import { describe, expect, it, vi } from "vitest";
import { RiskTier } from "@eventflow/db";
import { ToolRegistry } from "../../src/core/tool-registry";
import { module01_02Tools, registerModule01_02Tools } from "../../src/specialists/tools/mod01-02.tools";
import { specialistRegistry } from "../../src/specialists/specialist.registry";
import { UniversityIdentityService } from "../../src/modules/01-identity/university.service";

describe("Prompt 52 identity and organization tool contracts", () => {
  it("registers exactly nine unique Admin tools, idempotently", () => {
    const registry = new ToolRegistry();
    registerModule01_02Tools(registry);
    registerModule01_02Tools(registry);
    expect(registry.getAll()).toHaveLength(9);
    expect(module01_02Tools.map((tool) => tool.name)).toEqual([
      "whoami", "list_memberships", "switch_university", "find_people",
      "check_academic_calendar", "invite_user", "assign_role", "list_clubs", "get_club",
    ]);
    expect(new Set(module01_02Tools.map((tool) => tool.name)).size).toBe(9);
    expect(module01_02Tools.every((tool) => tool.specialist === "admin")).toBe(true);
    const admin = specialistRegistry.get("admin");
    expect(module01_02Tools.every((tool) => admin.toolNames.includes(tool.name))).toBe(true);
  });

  it("preserves risk tiers, permissions and self-service scope", () => {
    const byName = Object.fromEntries(module01_02Tools.map((tool) => [tool.name, tool]));
    for (const name of ["whoami", "list_memberships", "switch_university", "check_academic_calendar"]) {
      expect(byName[name]).toMatchObject({ riskTier: RiskTier.T0, isSelfService: true });
    }
    expect(byName.invite_user).toMatchObject({ riskTier: RiskTier.T2, permissionCode: "user.invite" });
    expect(byName.assign_role).toMatchObject({ riskTier: RiskTier.T3, permissionCode: "role.assign" });
    expect(byName.find_people?.permissionCode).toBe("directory.read");
    expect(byName.list_clubs?.permissionCode).toBe("club.read");
    expect(byName.get_club?.permissionCode).toBe("club.read");
  });

  it("rejects caller identity overrides and malformed protected inputs", () => {
    const byName = Object.fromEntries(module01_02Tools.map((tool) => [tool.name, tool]));
    expect(byName.whoami?.zodInputSchema.safeParse({ userId: "foreign" }).success).toBe(false);
    expect(byName.list_memberships?.zodInputSchema.safeParse({ userId: "foreign" }).success).toBe(false);
    expect(byName.switch_university?.zodInputSchema.safeParse({ targetMembershipId: "bad" }).success).toBe(false);
    expect(byName.find_people?.zodInputSchema.safeParse({}).success).toBe(false);
    expect(byName.check_academic_calendar?.zodInputSchema.safeParse({ date: "nonsense" }).success).toBe(false);
    expect(byName.invite_user?.zodInputSchema.safeParse({ email: "bad", roleCode: "STUDENT" }).success).toBe(false);
    expect(byName.assign_role?.zodInputSchema.safeParse({ targetMembershipId: "bad", roleCode: "ADMIN" }).success).toBe(false);
    expect(byName.get_club?.zodInputSchema.safeParse({ clubId: "bad" }).success).toBe(false);
  });

  it("omits contact data from AI directory output even if the domain permits PII", async () => {
    const spy = vi.spyOn(UniversityIdentityService, "searchCampusDirectory").mockResolvedValue({
      items: [{ membershipId: "member", displayName: "Test Person", campus: null,
        department: null, roles: [], email: "private@example.test", phone: "+123456789" }],
      nextOffset: null,
    });
    try {
      const tool = module01_02Tools.find((entry) => entry.name === "find_people")!;
      const result = await tool.execute({} as never, { query: "Test" });
      expect(result.items[0]).toMatchObject({ email: null, phone: null });
    } finally {
      spy.mockRestore();
    }
  });
});
