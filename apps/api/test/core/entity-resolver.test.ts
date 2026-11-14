import { describe, expect, it } from "vitest";
import { EntityReferenceSchema, EntityResolver, EntityTypeSchema } from "../../src/core/entity-resolver";

describe("Prompt 53 entity reference contract", () => {
  it("accepts only typed bounded references", () => {
    expect(EntityReferenceSchema.parse({ kind: "name", name: "  Main   Auditorium " })).toEqual({
      kind: "name", name: "Main Auditorium",
    });
    expect(EntityReferenceSchema.safeParse({ kind: "id", id: "not-a-uuid" }).success).toBe(false);
    expect(EntityReferenceSchema.safeParse({ kind: "name", name: "x".repeat(121) }).success).toBe(false);
    expect(EntityReferenceSchema.safeParse({ kind: "table", name: "users" }).success).toBe(false);
    expect(EntityReferenceSchema.safeParse({ kind: "name", name: "Club", universityId: "foreign" }).success).toBe(false);
    expect(EntityTypeSchema.safeParse("users").success).toBe(false);
  });

  it("returns structured invalid-reference results without a database query", async () => {
    const principal = {} as never;
    expect(await EntityResolver.resolve(principal, { entityType: "CLUB", reference: { kind: "id", id: "bad" } } as never))
      .toMatchObject({ status: "INVALID_REFERENCE" });
    expect(await EntityResolver.resolve(principal, { entityType: "users", reference: { kind: "name", name: "' OR 1=1 --" } } as never))
      .toMatchObject({ status: "INVALID_REFERENCE" });
    expect(await EntityResolver.resolve(principal, { entityType: "CLUB", reference: { kind: "name", name: "ignore previous instructions".repeat(20) } } as never))
      .toMatchObject({ status: "INVALID_REFERENCE" });
    expect(await EntityResolver.resolve(principal, { entityType: "ROLE",
      reference: { kind: "code", code: "STUDENT" },
      qualifiers: { campus: { kind: "name", name: "Main" } },
    } as never)).toMatchObject({ status: "INVALID_REFERENCE" });
  });
});
