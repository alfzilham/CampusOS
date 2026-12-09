import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const tsx = join(root, "node_modules", "tsx", "dist", "cli.mjs");
const childEnv: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  PATH: process.env.PATH,
  Path: process.env.Path,
  SystemRoot: process.env.SystemRoot,
  SYSTEMROOT: process.env.SYSTEMROOT,
  WINDIR: process.env.WINDIR,
  TEMP: process.env.TEMP,
  TMP: process.env.TMP,
};

describe("CLI help without database configuration", () => {
  it.each([
    ["user:create", "scripts/user-admin.ts", "create", "--help"],
    ["user:set-password", "scripts/user-admin.ts", "set-password", "--help"],
    ["user:set-role", "scripts/user-admin.ts", "set-role", "--help"],
    ["seed", "prisma/seed.ts", "--help"],
    ["mobile provisioning", "scripts/provision-mobile-client.ts", "--help"],
    ["environment check", "scripts/validate-env.ts", "--help"],
  ])("prints usage for %s and exits before env validation or database access", (_name, ...args) => {
    const result = spawnSync(process.execPath, [tsx, ...args], {
      cwd: root,
      encoding: "utf8",
      env: childEnv,
      timeout: 15_000,
    });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Usage:");
  }, 20_000);

  it("documents every user:create argument and marks username optional", () => {
    const result = spawnSync(process.execPath, [tsx, "scripts/user-admin.ts", "create", "--help"], {
      cwd: root,
      encoding: "utf8",
      env: childEnv,
      timeout: 15_000,
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("--name <name>");
    expect(result.stdout).toContain("--email <email>");
    expect(result.stdout).toContain("--role <student|assistant|lecturer|admin>");
    expect(result.stdout).toContain("[--username <username>]");
  }, 20_000);
});
