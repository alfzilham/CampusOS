import { describe, expect, it } from "vitest";
import { assessMigrations, isBlocking, type AppliedMigration } from "./migration-status";

const applied = (migrationName: string, overrides: Partial<AppliedMigration> = {}): AppliedMigration => ({
  migrationName,
  finishedAt: new Date("2026-12-01T00:00:00Z"),
  rolledBackAt: null,
  ...overrides,
});

describe("assessMigrations", () => {
  it("reports nothing when every committed migration is applied", () => {
    const result = assessMigrations(["20260101000000_a", "20260102000000_b"], [applied("20260101000000_a"), applied("20260102000000_b")]);
    expect(result).toEqual({ pending: [], failed: [], unknownApplied: [] });
    expect(isBlocking(result)).toBe(false);
  });

  it("lists committed migrations the database has not applied", () => {
    const result = assessMigrations(["20260101000000_a", "20260102000000_b"], [applied("20260101000000_a")]);
    expect(result.pending).toEqual(["20260102000000_b"]);
    expect(isBlocking(result)).toBe(true);
  });

  it("lists failed migrations but not rolled-back ones", () => {
    const result = assessMigrations(["20260101000000_a", "20260102000000_b"], [
      applied("20260101000000_a", { finishedAt: null }),
      applied("20260102000000_b", { finishedAt: null, rolledBackAt: new Date("2026-12-02T00:00:00Z") }),
    ]);
    expect(result.failed).toEqual(["20260101000000_a"]);
    expect(result.pending).toEqual([]);
    expect(isBlocking(result)).toBe(true);
  });

  it("warns about applied migrations missing locally without blocking", () => {
    const result = assessMigrations(["20260101000000_a"], [applied("20260101000000_a"), applied("20260103000000_c")]);
    expect(result.unknownApplied).toEqual(["20260103000000_c"]);
    expect(isBlocking(result)).toBe(false);
  });
});
