import { describe, expect, it, vi } from "vitest";
import { userInviteSchema, userPatchSchema } from "../models/admin-schema";
import * as admin from "./admin-service";

const actor = { id: "a1", role: "admin" as const };

function deps(over: Partial<admin.AdminRepository> = {}): admin.AdminDependencies & { repository: admin.AdminRepository } {
  const repository: admin.AdminRepository = {
    listUsers: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    findUser: vi.fn().mockResolvedValue({ id: "u1", role: "student", disabled: false, email: "u@ui.ac.id" }),
    updateUser: vi.fn().mockResolvedValue(undefined), revokeSessions: vi.fn().mockResolvedValue(undefined),
    emailTaken: vi.fn().mockResolvedValue(false), createUser: vi.fn().mockResolvedValue({ id: "n1" }),
    listAudit: vi.fn().mockResolvedValue({ items: [], total: 0 }), listProjects: vi.fn().mockResolvedValue([]),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), sendInvite: vi.fn().mockResolvedValue(undefined) };
}

describe("admin-only access", () => {
  it("denies every non-admin role on every operation", async () => {
    for (const role of ["student", "assistant", "lecturer"] as const) {
      const a = { id: "x", role };
      await expect(admin.listUsers(a, { page: 1, limit: 20 }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(admin.updateUser(a, "u1", { role: "lecturer" }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(admin.inviteUser(a, { name: "Budi", email: "b@x.id", role: "student" }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(admin.listAuditLog(a, { page: 1, limit: 20 }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(admin.listFinalProjects(a, {}, deps())).rejects.toMatchObject({ status: 403 });
    }
  });
});

describe("changing users", () => {
  it("changes a role and audits the before and after", async () => {
    const d = deps();
    await expect(admin.updateUser(actor, "u1", { role: "lecturer" }, d)).resolves.toMatchObject({ role: "lecturer" });
    expect(d.repository.updateUser).toHaveBeenCalledWith("u1", { role: "lecturer" });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "user.role_changed", metadata: { from: "student", to: "lecturer" } }));
  });

  it("disabling revokes sessions; enabling does not; no-ops change nothing", async () => {
    const d = deps();
    await admin.updateUser(actor, "u1", { disabled: true }, d);
    expect(d.repository.revokeSessions).toHaveBeenCalledWith("u1");
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "user.disabled" }));
    const enable = deps({ findUser: vi.fn().mockResolvedValue({ id: "u1", role: "student", disabled: true, email: "x" }) });
    await admin.updateUser(actor, "u1", { disabled: false }, enable);
    expect(enable.repository.revokeSessions).not.toHaveBeenCalled();
    const noop = deps();
    await admin.updateUser(actor, "u1", { role: "student" }, noop);
    expect(noop.repository.updateUser).not.toHaveBeenCalled();
  });

  it("never lets an admin change themselves or another admin, and never assigns admin", async () => {
    await expect(admin.updateUser(actor, "a1", { disabled: true }, deps({ findUser: vi.fn().mockResolvedValue({ id: "a1", role: "admin", disabled: false, email: "x" }) }))).rejects.toMatchObject({ status: 403 });
    await expect(admin.updateUser(actor, "a2", { disabled: true }, deps({ findUser: vi.fn().mockResolvedValue({ id: "a2", role: "admin", disabled: false, email: "x" }) }))).rejects.toMatchObject({ status: 403 });
    await expect(admin.updateUser(actor, "nope", { role: "student" }, deps({ findUser: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    expect(userPatchSchema.safeParse({ role: "admin" }).success).toBe(false);
    expect(userPatchSchema.safeParse({}).success).toBe(false);
  });
});

describe("invites", () => {
  it("creates a verified account, audits it and sends the invite", async () => {
    const d = deps();
    await expect(admin.inviteUser(actor, { name: "Budi Santoso", email: "budi@gmail.com", role: "lecturer" }, d)).resolves.toEqual({ id: "n1" });
    expect(d.sendInvite).toHaveBeenCalledWith({ email: "budi@gmail.com", name: "Budi Santoso" });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "user.invited", metadata: { role: "lecturer" } }));
  });

  it("rejects an existing email (including a race) and survives a mail failure", async () => {
    const input = { name: "Budi", email: "budi@gmail.com", role: "student" as const };
    await expect(admin.inviteUser(actor, input, deps({ emailTaken: vi.fn().mockResolvedValue(true) }))).rejects.toMatchObject({ status: 409 });
    await expect(admin.inviteUser(actor, input, deps({ createUser: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 409 });
    const failing = deps();
    failing.sendInvite = vi.fn().mockRejectedValue(new Error("mail"));
    await expect(admin.inviteUser(actor, input, failing)).resolves.toBeDefined();
    expect(userInviteSchema.safeParse({ ...input, role: "admin" }).success).toBe(false);
    expect(userInviteSchema.parse({ ...input, email: " BUDI@Gmail.com " }).email).toBe("budi@gmail.com");
  });
});
