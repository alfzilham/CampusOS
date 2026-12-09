import { describe, expect, it } from "vitest";
import { APP_ROLES, ELEVATED_ROLES, hasPermission, isAppRole, requirePermission } from "./rbac";

describe("rbac", () => {
  it("recognises only the four application roles", () => {
    for (const role of APP_ROLES) expect(isAppRole(role)).toBe(true);
    for (const role of ["root", "", "Admin", null, undefined, 1]) expect(isAppRole(role)).toBe(false);
  });

  it("lets every role read its own data and nothing else for students", () => {
    expect(hasPermission("student", "self:read")).toBe(true);
    for (const permission of ["class:manage", "attendance:run", "grade:write", "user:manage", "role:approve", "audit:read", "news:manage"] as const) {
      expect(hasPermission("student", permission)).toBe(false);
    }
  });

  it("scopes elevated permissions to the intended roles", () => {
    expect(hasPermission("lecturer", "grade:write")).toBe(true);
    expect(hasPermission("admin", "grade:write")).toBe(false);
    expect(hasPermission("assistant", "attendance:run")).toBe(true);
    expect(hasPermission("assistant", "class:manage")).toBe(false);
    expect(hasPermission("admin", "role:approve")).toBe(true);
    expect(hasPermission("lecturer", "audit:read")).toBe(false);
  });

  it("denies unknown roles", () => {
    expect(hasPermission("superuser", "self:read")).toBe(false);
  });

  it("requirePermission throws a 403 AppError", () => {
    expect(() => requirePermission({ role: "student" }, "user:manage")).toThrowError(expect.objectContaining({ code: "FORBIDDEN", status: 403 }));
    expect(() => requirePermission({ role: "admin" }, "user:manage")).not.toThrow();
  });

  it("never treats student as elevated", () => {
    expect(ELEVATED_ROLES).not.toContain("student");
  });
});
