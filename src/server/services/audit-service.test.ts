import { describe, expect, it, vi } from "vitest";
import { auditRetentionCutoff, purgeExpiredAuditEvents, recordAuditEvent, scrubMetadata, type AuditRepository } from "./audit-service";

function repo(): AuditRepository {
  return { insert: vi.fn().mockResolvedValue(undefined), deleteOlderThan: vi.fn().mockResolvedValue(3) };
}

describe("audit service", () => {
  it("redacts credentials and personal identifiers from metadata", () => {
    expect(scrubMetadata({
      password: "x", newPassword: "y", accessToken: "t", nim: "123", role: "lecturer",
      note: "mail budi@kampus.ac.id now", nested: { cookie: "c", ok: 1 },
    })).toEqual({
      password: "[redacted]", newPassword: "[redacted]", accessToken: "[redacted]", nim: "[redacted]", role: "lecturer",
      note: "mail [email] now", nested: { cookie: "[redacted]", ok: 1 },
    });
  });

  it("stores a scrubbed record with actor details", async () => {
    const repository = repo();
    await recordAuditEvent({ actor: { id: "a1", role: "admin" }, action: "role.approve", targetType: "user", targetId: "u1", metadata: { token: "s" }, requestId: "r1" }, repository);
    expect(repository.insert).toHaveBeenCalledWith(expect.objectContaining({
      actorId: "a1", actorRole: "admin", action: "role.approve", targetType: "user", targetId: "u1", metadata: { token: "[redacted]" }, requestId: "r1",
    }));
  });

  it("supports system events without an actor", async () => {
    const repository = repo();
    await recordAuditEvent({ actor: null, action: "audit.purge" }, repository);
    expect(repository.insert).toHaveBeenCalledWith(expect.objectContaining({ actorId: null, actorRole: null, metadata: {} }));
  });

  it("purges events older than 24 months", async () => {
    const repository = repo();
    const now = new Date("2026-12-09T00:00:00.000Z");
    expect(auditRetentionCutoff(now).toISOString()).toBe("2024-12-09T00:00:00.000Z");
    await expect(purgeExpiredAuditEvents(now, repository)).resolves.toBe(3);
    expect(repository.deleteOlderThan).toHaveBeenCalledWith(new Date("2024-12-09T00:00:00.000Z"));
  });
});
