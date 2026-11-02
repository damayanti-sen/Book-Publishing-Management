import { describe, expect, it } from "vitest";

import {
  canManageBooks,
  canManageRoles,
  canReview,
  visibleModules,
} from "@/lib/roles";

// These are the access rules the interface must follow, mirroring the row
// level security in the database.
describe("module access rules", () => {
  it("shows an author manuscripts, reviews, own contracts and the catalog", () => {
    expect(visibleModules(["author"]).map((module) => module.key)).toEqual([
      "manuscripts",
      "reviews",
      "contracts",
      "catalog",
    ]);
  });

  it("shows production staff only production, catalog and reports", () => {
    expect(visibleModules(["production"]).map((module) => module.key)).toEqual([
      "production",
      "catalog",
      "reports",
    ]);
  });

  it("shows an editor everything except user and account management", () => {
    expect(visibleModules(["editor"]).map((module) => module.key)).toEqual([
      "manuscripts",
      "reviews",
      "contracts",
      "production",
      "catalog",
      "reports",
    ]);
  });

  it("shows an admin all seven modules", () => {
    expect(visibleModules(["admin"])).toHaveLength(7);
  });

  it("keeps role management with admins only", () => {
    expect(canManageRoles(["admin"])).toBe(true);
    expect(canManageRoles(["editor"])).toBe(false);
    expect(canManageRoles(["author"])).toBe(false);
    expect(canManageRoles(["production"])).toBe(false);
  });

  it("keeps catalog changes with admins, editors and production staff", () => {
    expect(canManageBooks(["production"])).toBe(true);
    expect(canManageBooks(["author"])).toBe(false);
  });

  it("keeps review decisions with admins and editors", () => {
    expect(canReview(["editor"])).toBe(true);
    expect(canReview(["production"])).toBe(false);
    expect(canReview(["author"])).toBe(false);
  });
});
