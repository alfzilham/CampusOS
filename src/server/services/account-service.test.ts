import { describe, expect, it, vi } from "vitest";
import { cancelAccountDeletion, DELETION_GRACE_DAYS, exportAccountData, getDeletionStatus, purgeDate, purgeDeletedAccounts, requestAccountDeletion, type AccountDependencies, type AccountRepository } from "./account-service";

const actor = { id: "u1", role: "student" as const };
const now = new Date("2026-12-09T00:00:00.000Z");
const exportData = {
  account: { id: "u1" },
  profile: null,
  notificationPreferences: {},
  tasks: [],
  notifications: [],
  schedule: { terms: [], courses: [], events: [] },
  academics: { enrollments: [], grades: [], attendance: [], submissions: [], finance: [] },
  messages: [],
  files: [],
};

function deps(overrides: Partial<AccountRepository> = {}, storage: AccountDependencies["storage"] | null = { remove: vi.fn().mockResolvedValue(undefined) }): AccountDependencies & { repository: AccountRepository } {
  const repository: AccountRepository = {
    gatherExport: vi.fn().mockResolvedValue(exportData),
    getDeletionRequestedAt: vi.fn().mockResolvedValue(null),
    setDeletionRequestedAt: vi.fn().mockResolvedValue(undefined),
    revokeAllSessions: vi.fn().mockResolvedValue(undefined),
    findExpiredDeletionIds: vi.fn().mockResolvedValue([]),
    findOwnedFileKeys: vi.fn().mockResolvedValue([]),
    deleteUsers: vi.fn().mockResolvedValue(0),
    ...overrides,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), storage: storage ?? undefined, now: () => now };
}

describe("account export", () => {
  it("exports only the actor's data and audits it", async () => {
    const d = deps();
    const result = await exportAccountData(actor, d);
    expect(d.repository.gatherExport).toHaveBeenCalledWith("u1");
    expect(result.generatedAt).toBe(now.toISOString());
    expect(result.academics).toEqual(exportData.academics);
    expect(result.messages).toEqual([]);
    expect(result.files).toEqual([]);
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "account.export", targetId: "u1" }));
  });

  it("reports a missing account", async () => {
    await expect(exportAccountData(actor, deps({ gatherExport: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
  });
});

describe("account deletion", () => {
  it("refuses without a verified password and changes nothing", async () => {
    const d = deps();
    await expect(requestAccountDeletion(actor, { passwordVerified: false }, d)).rejects.toMatchObject({ status: 403 });
    expect(d.repository.setDeletionRequestedAt).not.toHaveBeenCalled();
    expect(d.repository.revokeAllSessions).not.toHaveBeenCalled();
  });

  it("schedules the purge 30 days out, ends sessions and audits", async () => {
    const d = deps();
    const status = await requestAccountDeletion(actor, { passwordVerified: true }, d);
    expect(d.repository.setDeletionRequestedAt).toHaveBeenCalledWith("u1", now);
    expect(d.repository.revokeAllSessions).toHaveBeenCalledWith("u1");
    expect(status).toEqual({ pending: true, requestedAt: now.toISOString(), purgeAfter: purgeDate(now).toISOString() });
    expect(purgeDate(now).toISOString()).toBe("2027-01-08T00:00:00.000Z");
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "account.deletion_requested" }));
  });

  it("does not extend the grace period when requested twice", async () => {
    const first = new Date("2026-12-01T00:00:00.000Z");
    const d = deps({ getDeletionRequestedAt: vi.fn().mockResolvedValue(first) });
    const status = await requestAccountDeletion(actor, { passwordVerified: true }, d);
    expect(d.repository.setDeletionRequestedAt).not.toHaveBeenCalled();
    expect(status.requestedAt).toBe(first.toISOString());
  });

  it("can be cancelled during the grace period", async () => {
    const d = deps({ getDeletionRequestedAt: vi.fn().mockResolvedValue(now) });
    expect(await getDeletionStatus(actor, d)).toMatchObject({ pending: true });
    expect(await cancelAccountDeletion(actor, d)).toEqual({ pending: false, requestedAt: null, purgeAfter: null });
    expect(d.repository.setDeletionRequestedAt).toHaveBeenCalledWith("u1", null);
  });

  it("purges only accounts past the grace period", async () => {
    const d = deps({ findExpiredDeletionIds: vi.fn().mockResolvedValue(["a", "b"]), deleteUsers: vi.fn().mockResolvedValue(2) });
    await expect(purgeDeletedAccounts(now, d)).resolves.toEqual({ purged: 2, failed: [] });
    const cutoff = (d.repository.findExpiredDeletionIds as ReturnType<typeof vi.fn>).mock.calls[0][0] as Date;
    expect(now.getTime() - cutoff.getTime()).toBe(DELETION_GRACE_DAYS * 86400000);
    expect(d.audit).toHaveBeenCalledTimes(2);
    expect((await purgeDeletedAccounts(now, deps())).purged).toBe(0);
  });

  it("removes stored files before deleting the account rows", async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    const deleteUsers = vi.fn().mockResolvedValue(1);
    const d = deps({ findExpiredDeletionIds: vi.fn().mockResolvedValue(["a"]), findOwnedFileKeys: vi.fn().mockResolvedValue([{ userId: "a", key: "media/a/1.pdf" }]), deleteUsers }, { remove });
    await purgeDeletedAccounts(now, d);
    expect(remove).toHaveBeenCalledWith("media/a/1.pdf");
    expect(remove.mock.invocationCallOrder[0]).toBeLessThan(deleteUsers.mock.invocationCallOrder[0]);
  });

  it("keeps an account and audits it when a stored file cannot be removed", async () => {
    const remove = vi.fn().mockRejectedValue(new Error("storage down"));
    const deleteUsers = vi.fn().mockResolvedValue(1);
    const d = deps({
      findExpiredDeletionIds: vi.fn().mockResolvedValue(["a", "b"]),
      findOwnedFileKeys: vi.fn().mockResolvedValue([{ userId: "b", key: "media/b/1.pdf" }]),
      deleteUsers,
    }, { remove });
    await expect(purgeDeletedAccounts(now, d)).resolves.toEqual({ purged: 1, failed: ["b"] });
    expect(deleteUsers).toHaveBeenCalledWith(["a"]);
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "account.purge_failed", targetId: "b" }));
  });

  it("keeps an account with files when storage is not configured", async () => {
    const deleteUsers = vi.fn().mockResolvedValue(0);
    const d = deps({ findExpiredDeletionIds: vi.fn().mockResolvedValue(["a"]), findOwnedFileKeys: vi.fn().mockResolvedValue([{ userId: "a", key: "media/a/1.pdf" }]), deleteUsers }, null);
    await expect(purgeDeletedAccounts(now, d)).resolves.toEqual({ purged: 0, failed: ["a"] });
    expect(deleteUsers).not.toHaveBeenCalled();
  });

  it("can be retried after storage recovers", async () => {
    const failing = deps({ findExpiredDeletionIds: vi.fn().mockResolvedValue(["a"]), findOwnedFileKeys: vi.fn().mockResolvedValue([{ userId: "a", key: "media/a/1.pdf" }]) }, { remove: vi.fn().mockRejectedValue(new Error("down")) });
    expect((await purgeDeletedAccounts(now, failing)).failed).toEqual(["a"]);
    const recovered = deps({ findExpiredDeletionIds: vi.fn().mockResolvedValue(["a"]), findOwnedFileKeys: vi.fn().mockResolvedValue([{ userId: "a", key: "media/a/1.pdf" }]), deleteUsers: vi.fn().mockResolvedValue(1) });
    expect(await purgeDeletedAccounts(now, recovered)).toEqual({ purged: 1, failed: [] });
    expect(recovered.repository.deleteUsers).toHaveBeenCalledWith(["a"]);
  });
});
