import { afterEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
vi.mock("server-only", () => ({}));
import { withApiLogging } from "./server-logger";

function routeFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? routeFiles(path) : entry.name === "route.ts" ? [path] : [];
  });
}

describe("privacy-safe API request logging", () => {
  afterEach(() => vi.restoreAllMocks());

  it("logs allowlisted request metadata without URL, headers, or body data", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const request = new Request("https://campusos.example.test/api/v1/tasks?email=student@example.test&token=secret-token", {
      method: "POST",
      headers: { authorization: "Bearer secret-header" },
      body: "{\"studentName\":\"Private Name\"}",
    });
    const handler = withApiLogging("/api/v1/tasks", "POST", async () => Response.json({ data: "private response" }, { status: 201 }));

    const response = await handler(request);
    const record = JSON.parse(String(info.mock.calls[0][0])) as Record<string, unknown>;

    expect(response.status).toBe(201);
    expect(record).toEqual(expect.objectContaining({
      level: "info",
      event: "http.request",
      method: "POST",
      route: "/api/v1/tasks",
      status: 201,
      requestId: expect.any(String),
      timestamp: expect.any(String),
      durationMs: expect.any(Number),
    }));
    expect(JSON.stringify(record)).not.toMatch(/student@example\.test|secret-token|secret-header|Private Name|private response/);
  });

  it("logs a sanitized 500 and rethrows failures without recording error text", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const failure = new Error("token=secret-token student@example.test");
    const handler = withApiLogging("/api/v1/auth/[...all]", "POST", async () => { throw failure; });

    await expect(handler(new Request("https://campusos.example.test/api/v1/auth/sign-in", { method: "POST" }))).rejects.toBe(failure);
    const record = JSON.parse(String(info.mock.calls[0][0])) as Record<string, unknown>;
    expect(record).toEqual(expect.objectContaining({ level: "error", status: 500, route: "/api/v1/auth/[...all]" }));
    expect(JSON.stringify(record)).not.toMatch(/secret-token|student@example\.test/);
  });

  it("applies the logger to every API route handler", () => {
    const apiDirectory = resolve(process.cwd(), "src/app/api");
    const routes = routeFiles(apiDirectory);
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) {
      const source = readFileSync(route, "utf8");
      expect(source, `${route} must use the shared logger`).toContain("withApiLogging");
      const methods = source.split("\n").filter((line) => /^export const (GET|POST|PUT|PATCH|DELETE)\s*=/.test(line));
      expect(methods.length, `${route} must export its HTTP methods`).toBeGreaterThan(0);
      for (const method of methods) expect(method, `${route} must wrap ${method}`).toContain("= withApiLogging(");
    }
  });
});
