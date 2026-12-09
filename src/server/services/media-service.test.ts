import { describe, expect, it, vi } from "vitest";
import { MemoryStorageService } from "./storage/memory-adapter";
import * as m from "./media-service";

const student = { id: "s1", role: "student" as const };
const lecturer = { id: "l1", role: "lecturer" as const };
const admin = { id: "a1", role: "admin" as const };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const dto = { id: "m1", name: "a.png", contentType: "image/png", size: 7, purpose: "general" as const, createdAt: "x" };
const record = { id: "m1", ownerId: "s1", key: "media/s1/m1.png", name: "a.png", contentType: "image/png", size: 7, purpose: "submission" as const, deletedAt: null, attachedToSubmission: false };
const now = new Date("2026-12-12T05:00:00.000Z");

function deps(over: Partial<m.MediaRepository> = {}) {
  const repository: m.MediaRepository = {
    countActive: vi.fn().mockResolvedValue(0), countUploadsSince: vi.fn().mockResolvedValue(0), create: vi.fn().mockResolvedValue(dto),
    list: vi.fn().mockResolvedValue({ items: [], total: 0 }), find: vi.fn().mockResolvedValue(record), canRead: vi.fn().mockResolvedValue(false), markDeleted: vi.fn().mockResolvedValue(undefined), ...over,
  };
  const storage = new MemoryStorageService();
  return { repository, storage, audit: vi.fn().mockResolvedValue(undefined), now: () => now };
}
const input = (over: Partial<m.UploadInput> = {}): m.UploadInput => ({ name: "a.png", contentType: "image/png", body: PNG, purpose: "general", ...over });

describe("upload", () => {
  it("stores the file under the owner's prefix and records it", async () => {
    const d = deps();
    await expect(m.uploadMedia(student, input(), d)).resolves.toBe(dto);
    const [key] = [...d.storage.objects.keys()];
    expect(key).toMatch(/^media\/s1\/[0-9a-f-]+\.png$/);
    expect(d.repository.create).toHaveBeenCalledWith(expect.objectContaining({ ownerId: "s1", key, size: 7, purpose: "general" }));
  });

  it("refuses oversized, empty, disallowed and disguised files before touching storage", async () => {
    const d = deps();
    await expect(m.uploadMedia(student, input({ body: new Uint8Array(m.MEDIA_UPLOAD_POLICY.maxBytes + 1) }), d)).rejects.toMatchObject({ status: 413 });
    await expect(m.uploadMedia(student, input({ body: new Uint8Array() }), d)).rejects.toMatchObject({ status: 400 });
    await expect(m.uploadMedia(student, input({ contentType: "application/x-msdownload", body: new Uint8Array([0x4d, 0x5a, 0]) }), d)).rejects.toMatchObject({ status: 400 });
    await expect(m.uploadMedia(student, input({ contentType: "image/png", body: new TextEncoder().encode("<script>alert(1)</script>") }), d)).rejects.toMatchObject({ status: 400 });
    expect(d.storage.objects.size).toBe(0);
  });

  it("rate limits bursts and caps the library size", async () => {
    await expect(m.uploadMedia(student, input(), deps({ countUploadsSince: vi.fn().mockResolvedValue(m.MAX_UPLOADS_PER_MINUTE) }))).rejects.toMatchObject({ status: 429 });
    await expect(m.uploadMedia(student, input(), deps({ countActive: vi.fn().mockResolvedValue(m.MAX_FILES_PER_USER) }))).rejects.toMatchObject({ status: 409 });
  });

  it("removes the object when recording fails and reports unavailable storage", async () => {
    const d = deps({ create: vi.fn().mockRejectedValue(new Error("db")) });
    await expect(m.uploadMedia(student, input(), d)).rejects.toThrow("db");
    expect(d.storage.objects.size).toBe(0);
    const broken = { ...deps(), storage: { put: vi.fn().mockRejectedValue(new (await import("./storage/storage-service")).StorageError("disabled")), createSignedUrl: vi.fn(), remove: vi.fn() } };
    await expect(m.uploadMedia(student, input(), broken)).rejects.toMatchObject({ status: 503 });
  });

  it("cleans hostile file names", () => {
    expect(m.sanitizeFileName("../../etc/passwd")).toBe("passwd");
    expect(m.sanitizeFileName("C:\\Users\\x\\laporan<1>.pdf")).toBe("laporan_1_.pdf");
    expect(m.sanitizeFileName("\u0000\u0007")).toBe("berkas");
    expect(m.sanitizeFileName("a".repeat(300)).length).toBe(120);
  });
});

describe("reading", () => {
  it("gives owners a short-lived signed URL without auditing", async () => {
    const d = deps(); await d.storage.put({ key: record.key, body: PNG, contentType: "image/png" });
    const result = await m.getMediaUrl(student, "m1", d);
    expect(result.url).toContain(record.key);
    expect(result.expiresAt).toBe(new Date(now.getTime() + 300_000).toISOString());
    expect(d.audit).not.toHaveBeenCalled();
  });

  it("hides files from strangers, deleted files and missing ids with the same 404", async () => {
    for (const d of [deps({ find: vi.fn().mockResolvedValue(null) }), deps({ find: vi.fn().mockResolvedValue({ ...record, deletedAt: now }) }), deps()]) {
      await expect(m.getMediaUrl({ id: "other", role: "student" }, "m1", d)).rejects.toMatchObject({ status: 404 });
    }
  });

  it("lets an authorized non-owner read and records that in the audit log", async () => {
    const d = deps({ canRead: vi.fn().mockResolvedValue(true) }); await d.storage.put({ key: record.key, body: PNG, contentType: "image/png" });
    await expect(m.getMediaUrl(lecturer, "m1", d)).resolves.toMatchObject({ name: "a.png" });
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "media.viewed", targetId: "m1" }));
  });
});

describe("deleting", () => {
  it("lets only the owner delete, and not files already handed in", async () => {
    const d = deps(); await d.storage.put({ key: record.key, body: PNG, contentType: "image/png" });
    await m.deleteOwnMedia(student, "m1", d);
    expect(d.repository.markDeleted).toHaveBeenCalledWith("m1", now);
    expect(d.storage.objects.size).toBe(0);
    await expect(m.deleteOwnMedia({ id: "x", role: "student" }, "m1", deps())).rejects.toMatchObject({ status: 404 });
    await expect(m.deleteOwnMedia(student, "m1", deps({ find: vi.fn().mockResolvedValue({ ...record, attachedToSubmission: true }) }))).rejects.toMatchObject({ status: 409 });
  });

  it("limits takedown to moderators and audits it", async () => {
    await expect(m.takedownMedia(student, "m1", deps())).rejects.toMatchObject({ status: 403 });
    const d = deps(); await m.takedownMedia(admin, "m1", d);
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "media.removed" }));
  });
});
