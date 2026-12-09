import { describe, expect, it, vi } from "vitest";
import { createRoleRequest, decideRoleRequest, listRoleRequestsForAdmin, type RoleRequestDependencies, type RoleRequestRepository } from "./role-request-service";

const dto = { id: "r1", requestedRole: "lecturer" as const, reason: "Dosen pengampu", status: "pending" as const, createdAt: "2026-12-09T00:00:00.000Z", decidedAt: null, decisionNote: null };
const student = { id: "s1", role: "student" as const };
const admin = { id: "a1", role: "admin" as const };

function deps(over: Partial<RoleRequestRepository> = {}, enabled = true): RoleRequestDependencies & { repository: RoleRequestRepository } {
  const repository: RoleRequestRepository = {
    create: vi.fn().mockResolvedValue({ ok: true, request: dto }),
    listOwn: vi.fn().mockResolvedValue([dto]),
    listForAdmin: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    findForDecision: vi.fn().mockResolvedValue({ userId: "s1", requestedRole: "lecturer", status: "PENDING" }),
    decide: vi.fn().mockResolvedValue({ request: { ...dto, status: "approved" }, requester: { id: "s1", name: "Budi", email: "b@ui.ac.id" } }),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), notify: vi.fn().mockResolvedValue(undefined), isEnabled: () => enabled };
}

describe("role requests", () => {
  it("lets only students request, one pending at a time, and audits it", async () => {
    const d = deps();
    await expect(createRoleRequest(student, { role: "lecturer", reason: "Dosen pengampu" }, d)).resolves.toMatchObject({ id: "r1" });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "role_request.created" }));
    await expect(createRoleRequest({ id: "x", role: "lecturer" }, { role: "admin" as never, reason: "x" }, d)).rejects.toMatchObject({ status: 403 });
    const dup = deps({ create: vi.fn().mockResolvedValue({ ok: false, reason: "pending-exists" }) });
    await expect(createRoleRequest(student, { role: "assistant", reason: "Asisten lab" }, dup)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("is unavailable while the flag is off", async () => {
    await expect(createRoleRequest(student, { role: "lecturer", reason: "Dosen pengampu" }, deps({}, false))).rejects.toMatchObject({ status: 503 });
  });

  it("restricts listing and deciding to admins", async () => {
    const d = deps();
    for (const role of ["student", "assistant", "lecturer"] as const) {
      await expect(listRoleRequestsForAdmin({ id: "u", role }, { page: 1, limit: 20 }, d)).rejects.toMatchObject({ status: 403 });
      await expect(decideRoleRequest({ id: "u", role }, "r1", { decision: "approve" }, d)).rejects.toMatchObject({ status: 403 });
    }
    expect(d.repository.decide).not.toHaveBeenCalled();
  });

  it("approves, audits and notifies; delivery failure does not undo it", async () => {
    const d = deps();
    d.notify = vi.fn().mockRejectedValue(new Error("mail down"));
    await expect(decideRoleRequest(admin, "r1", { decision: "approve", note: "ok" }, d)).resolves.toMatchObject({ status: "approved" });
    expect(d.repository.decide).toHaveBeenCalledWith("r1", { approve: true, decidedById: "a1", note: "ok" });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "role_request.approved", targetId: "s1" }));
  });

  it("blocks self-decision, unknown ids and double decisions", async () => {
    await expect(decideRoleRequest(admin, "r1", { decision: "approve" }, deps({ findForDecision: vi.fn().mockResolvedValue({ userId: "a1", requestedRole: "lecturer", status: "PENDING" }) }))).rejects.toMatchObject({ status: 403 });
    await expect(decideRoleRequest(admin, "nope", { decision: "reject" }, deps({ findForDecision: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await expect(decideRoleRequest(admin, "r1", { decision: "reject" }, deps({ decide: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
