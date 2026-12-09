import { describe, expect, it, vi } from "vitest";
import { AppError } from "../services/app-error";
import { createRoleRequestControllers } from "./role-request-controller";

const dto = { id: "r1", requestedRole: "lecturer", reason: "Dosen pengampu", status: "pending", createdAt: "2026-12-09T00:00:00.000Z", decidedAt: null, decisionNote: null };
function make(role: "student" | "admin" = "student", extra: Record<string, unknown> = {}) {
  const repository = {
    create: vi.fn().mockResolvedValue({ ok: true, request: dto }), listOwn: vi.fn().mockResolvedValue([dto]),
    listForAdmin: vi.fn().mockResolvedValue({ items: [], total: 0 }), findForDecision: vi.fn().mockResolvedValue({ userId: "s1", requestedRole: "lecturer", status: "PENDING" }),
    decide: vi.fn().mockResolvedValue({ request: dto, requester: { id: "s1", name: "B", email: "b@ui.ac.id" } }),
  };
  const getActor = vi.fn().mockResolvedValue({ id: role === "admin" ? "a1" : "s1", role });
  const deps = { repository, audit: vi.fn().mockResolvedValue(undefined), notify: vi.fn().mockResolvedValue(undefined), isEnabled: () => true, getActor, assertMutationOrigin: vi.fn(), ...extra };
  return { controllers: createRoleRequestControllers(deps), repository, getActor };
}
const json = (body: unknown) => new Request("http://local/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("role request controllers", () => {
  it("creates a request for the signed-in student and rejects invalid or privileged roles", async () => {
    const { controllers, repository, getActor } = make();
    expect((await controllers.create(json({ role: "lecturer", reason: "Dosen pengampu mata kuliah" }))).status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["profile:write"]);
    expect(repository.create).toHaveBeenCalledWith("s1", "lecturer", "Dosen pengampu mata kuliah");
    expect((await controllers.create(json({ role: "admin", reason: "Saya ingin jadi admin" }))).status).toBe(400);
    expect((await controllers.create(json({ role: "lecturer", reason: "pendek" }))).status).toBe(400);
    expect((await controllers.create(json({ role: "lecturer", reason: "Dosen pengampu", userId: "x" }))).status).toBe(400);
  });

  it("denies a student on admin endpoints", async () => {
    const { controllers, repository } = make("student");
    expect((await controllers.adminList(new Request("http://local/x"))).status).toBe(403);
    expect((await controllers.adminDecide(json({ decision: "approve" }), "r1")).status).toBe(403);
    expect(repository.decide).not.toHaveBeenCalled();
  });

  it("lets an admin list and decide, requiring admin scopes and origin", async () => {
    const { controllers, getActor, repository } = make("admin");
    expect((await controllers.adminList(new Request("http://local/x?status=pending&page=1"))).status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["admin:read"]);
    expect((await controllers.adminDecide(json({ decision: "approve" }), "r1")).status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["admin:write"]);
    expect(repository.decide).toHaveBeenCalled();
    expect((await controllers.adminDecide(json({ decision: "maybe" }), "r1")).status).toBe(400);
    expect((await controllers.adminList(new Request("http://local/x?status=weird"))).status).toBe(400);
  });

  it("rejects cross-origin writes", async () => {
    const { controllers } = make("admin", { assertMutationOrigin: () => { throw new AppError("FORBIDDEN", 403, "no"); } });
    expect((await controllers.adminDecide(json({ decision: "approve" }), "r1")).status).toBe(403);
  });

  it("requires authentication", async () => {
    const { controllers } = make("admin", { getActor: vi.fn().mockResolvedValue(null) });
    expect((await controllers.listOwn(new Request("http://local/x"))).status).toBe(401);
  });
});
