import { describe, expect, it, vi } from "vitest";
import { AppError } from "../services/app-error";
import { createAccountControllers } from "./account-controller";

const actor = { id: "u1", role: "student" as const };
function make(overrides: Record<string, unknown> = {}) {
  const repository = {
    gatherExport: vi.fn().mockResolvedValue({ account: { id: "u1" }, profile: null, notificationPreferences: {}, tasks: [], notifications: [], schedule: { terms: [], courses: [], events: [] }, academics: { enrollments: [], grades: [], attendance: [], submissions: [], finance: [] }, messages: [], files: [] }),
    getDeletionRequestedAt: vi.fn().mockResolvedValue(null),
    setDeletionRequestedAt: vi.fn().mockResolvedValue(undefined),
    revokeAllSessions: vi.fn().mockResolvedValue(undefined),
    findExpiredDeletionIds: vi.fn(), findOwnedFileKeys: vi.fn(), deleteUsers: vi.fn(),
  };
  const deps = { repository, audit: vi.fn().mockResolvedValue(undefined), getActor: vi.fn().mockResolvedValue(actor), assertMutationOrigin: vi.fn(), verifyPassword: vi.fn().mockResolvedValue(true), ...overrides };
  return { controllers: createAccountControllers(deps), deps, repository };
}
const post = (body: unknown) => new Request("http://local/api/v1/me/deletion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("account controllers", () => {
  it("serves the export as a no-store attachment for the authenticated owner", async () => {
    const { controllers, repository } = make();
    const response = await controllers.export(new Request("http://local/api/v1/me/export"));
    expect(response.headers.get("Content-Disposition")).toContain("attachment");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(repository.gatherExport).toHaveBeenCalledWith("u1");
  });

  it("requires authentication", async () => {
    const { controllers } = make({ getActor: vi.fn().mockResolvedValue(null) });
    expect((await controllers.export(new Request("http://local/x"))).status).toBe(401);
    expect((await controllers.requestDeletion(post({ password: "x" }))).status).toBe(401);
  });

  it("rejects deletion with a wrong password without touching data", async () => {
    const { controllers, repository } = make({ verifyPassword: vi.fn().mockResolvedValue(false) });
    expect((await controllers.requestDeletion(post({ password: "wrong" }))).status).toBe(403);
    expect(repository.setDeletionRequestedAt).not.toHaveBeenCalled();
  });

  it("validates the body and checks origin", async () => {
    const { controllers, deps } = make();
    expect((await controllers.requestDeletion(post({}))).status).toBe(400);
    expect((await controllers.requestDeletion(post({ password: "x", userId: "victim" }))).status).toBe(400);
    expect(deps.assertMutationOrigin).toHaveBeenCalled();
    const blocked = make({ assertMutationOrigin: () => { throw new AppError("FORBIDDEN", 403, "no"); } });
    expect((await blocked.controllers.cancelDeletion(new Request("http://local/x", { method: "DELETE" }))).status).toBe(403);
  });

  it("schedules deletion with a verified password and reports status", async () => {
    const { controllers, repository } = make();
    const response = await controllers.requestDeletion(post({ password: "correct-password" }));
    expect(response.status).toBe(200);
    expect((await response.json()).data.pending).toBe(true);
    expect(repository.revokeAllSessions).toHaveBeenCalledWith("u1");
  });
});
