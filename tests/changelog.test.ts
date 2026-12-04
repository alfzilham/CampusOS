import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseChangelog } from "../src/lib/changelog";

describe("parseChangelog", () => {
  it("reads the checked-in release history without fixture versions", () => {
    const source = readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8");
    const entries = parseChangelog(source);
    expect(entries.map((entry) => entry.version)).toContain("Unreleased");
    expect(entries.map((entry) => entry.version)).toContain("1.0.0");
    expect(entries.map((entry) => entry.version)).not.toContain("0.1.0");
    expect(entries.find((entry) => entry.version === "1.0.0")?.date).toBe("2026-12-03");
  });
});
