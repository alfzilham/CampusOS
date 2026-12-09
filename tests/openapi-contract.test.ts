import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const root = process.cwd();
const spec = parse(readFileSync(resolve(root, "docs/openapi.yaml"), "utf8")) as {
  paths: Record<string, Record<string, { tags?: string[]; responses?: Record<string, unknown>; security?: unknown[] }>>;
};

const HTTP = ["get", "post", "put", "patch", "delete"] as const;
/** Better Auth serves these through a catch-all route; the spec documents its endpoints individually. */
const isAuthProtocol = (path: string) => path.startsWith("/api/v1/auth/") || path.startsWith("/.well-known/");
const normalize = (path: string) => path.replace(/\{[^}]+\}/g, "{}");

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return routeFiles(full);
    return name === "route.ts" ? [full] : [];
  });
}

function implemented(): Set<string> {
  const found = new Set<string>();
  for (const dir of ["src/app/api", "src/app/.well-known"]) {
    for (const file of routeFiles(resolve(root, dir))) {
      const url = "/" + relative(resolve(root, "src/app"), file).split(sep).slice(0, -1).join("/");
      if (url.includes("[...")) continue;
      const path = url.replace(/\[([^\]]+)\]/g, "{$1}");
      if (isAuthProtocol(path)) continue;
      for (const match of readFileSync(file, "utf8").matchAll(/^export const (GET|POST|PUT|PATCH|DELETE)\s*=/gm)) {
        found.add(`${match[1].toLowerCase()} ${normalize(path)}`);
      }
    }
  }
  return found;
}

function documented(): Set<string> {
  const found = new Set<string>();
  for (const [path, item] of Object.entries(spec.paths)) {
    if (isAuthProtocol(path)) continue;
    for (const method of HTTP) if (item[method]) found.add(`${method} ${normalize(path)}`);
  }
  return found;
}

describe("OpenAPI contract", () => {
  it("parses as YAML and has paths", () => {
    expect(Object.keys(spec.paths).length).toBeGreaterThan(20);
  });

  it("finds the route handlers it is meant to compare", () => {
    expect(implemented().size).toBeGreaterThan(50);
    expect(documented().size).toBe(implemented().size);
  });

  it("documents every implemented route handler", () => {
    const docs = documented();
    const missing = [...implemented()].filter((op) => !docs.has(op));
    expect(missing, `Undocumented operations:\n${missing.join("\n")}`).toEqual([]);
  });

  it("does not document operations that have no handler", () => {
    const impl = implemented();
    const stale = [...documented()].filter((op) => !impl.has(op));
    expect(stale, `Documented but not implemented:\n${stale.join("\n")}`).toEqual([]);
  });

  it("gives every operation tags and responses, and a security declaration unless it is public", () => {
    const PUBLIC = new Set(["/api/health", "/api/v1/health", "/api/v1/public-config"]);
    for (const [path, item] of Object.entries(spec.paths)) {
      for (const method of HTTP) {
        const op = item[method];
        if (!op) continue;
        expect(op.tags?.length, `${method} ${path} needs tags`).toBeGreaterThan(0);
        expect(Object.keys(op.responses ?? {}).length, `${method} ${path} needs responses`).toBeGreaterThan(0);
        if (!PUBLIC.has(path) && !isAuthProtocol(path)) expect(op.security?.length, `${method} ${path} needs security`).toBeGreaterThan(0);
      }
    }
  });

  it("resolves every $ref to an existing component", () => {
    const text = readFileSync(resolve(root, "docs/openapi.yaml"), "utf8");
    const components = (parse(text) as { components: Record<string, Record<string, unknown>> }).components;
    const broken = [...new Set([...text.matchAll(/\$ref:\s*"#\/components\/(\w+)\/([^"]+)"/g)].map((m) => `${m[1]}/${m[2]}`))]
      .filter((ref) => { const [group, name] = ref.split("/"); return !components[group]?.[name]; });
    expect(broken, `Unresolved $ref: ${broken.join(", ")}`).toEqual([]);
  });
});
