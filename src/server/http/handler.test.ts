import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AppError } from "../services/app-error";
import { createHandler } from "./handler";

const actor = { id: "u1", role: "student" as const };
const deps = (over: Record<string, unknown> = {}) => ({ getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), ...over });
const post = (body: unknown) => new Request("http://local/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("createHandler", () => {
  it("requires authentication and forwards the scopes", async () => {
    const d = deps({ getActor: vi.fn().mockResolvedValue(null) });
    const handler = createHandler(d, { scopes: ["academic:read"], run: async () => 1 });
    expect((await handler(new Request("http://local/x"))).status).toBe(401);
    expect(d.getActor).toHaveBeenCalledWith(expect.any(Request), ["academic:read"]);
  });

  it("checks origin before doing anything for mutations", async () => {
    const run = vi.fn();
    const handler = createHandler(deps({ assertMutationOrigin: () => { throw new AppError("FORBIDDEN", 403, "no"); } }), { scopes: [], mutation: true, run });
    expect((await handler(post({}))).status).toBe(403);
    expect(run).not.toHaveBeenCalled();
  });

  it("validates query and body and passes parsed values and params", async () => {
    const run = vi.fn().mockResolvedValue({ ok: true });
    const handler = createHandler(deps(), { scopes: [], mutation: true, query: z.object({ n: z.coerce.number() }), body: z.object({ a: z.string() }).strict(), run });
    expect((await handler(new Request("http://local/x?n=x", { method: "POST" }), {})).status).toBe(400);
    expect((await handler(new Request("http://local/x?n=2", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a: 1 }) }))).status).toBe(400);
    const ok = await handler(new Request("http://local/x?n=2", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a: "s" }) }), { id: "7" });
    expect(ok.status).toBe(200);
    expect(run).toHaveBeenCalledWith(expect.objectContaining({ actor, query: { n: 2 }, body: { a: "s" }, params: { id: "7" } }));
  });

  it("adds pagination metadata and maps errors", async () => {
    const paged = createHandler(deps(), { scopes: [], paginated: true, query: z.object({ page: z.coerce.number().default(1), limit: z.coerce.number().default(20) }), run: async () => ({ items: [1], total: 41 }) });
    const body = await (await paged(new Request("http://local/x"))).json();
    expect(body.meta.pagination).toEqual({ page: 1, limit: 20, total: 41, totalPages: 3 });
    const failing = createHandler(deps(), { scopes: [], run: async () => { throw new Error("db password leak"); } });
    const response = await failing(new Request("http://local/x"));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("leak");
  });
});
