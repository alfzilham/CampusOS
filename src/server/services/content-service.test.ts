import { describe, expect, it, vi } from "vitest";
import { newsCreateSchema, reportCreateSchema } from "../models/content-schema";
import * as c from "./content-service";

const admin = { id: "a1", role: "admin" as const };
const student = { id: "s1", role: "student" as const };
const news = { id: "n1", slug: "uts-dimulai", title: "UTS dimulai", summary: "Ringkasan", body: "Isi", category: "akademik" as const, publishedAt: null, status: "draft" as const, updatedAt: "x" };

function deps(over: Partial<c.ContentRepository> = {}): c.ContentDependencies & { repository: c.ContentRepository } {
  const repository: c.ContentRepository = {
    listPublished: vi.fn().mockResolvedValue({ items: [], total: 0 }), findPublishedBySlug: vi.fn().mockResolvedValue(null), listAdmin: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    findAdmin: vi.fn().mockResolvedValue(news), slugExists: vi.fn().mockResolvedValue(false), create: vi.fn().mockResolvedValue(news), update: vi.fn().mockResolvedValue(undefined),
    setPublished: vi.fn().mockResolvedValue(undefined), remove: vi.fn().mockResolvedValue(true),
    targetLabel: vi.fn().mockResolvedValue({ exists: true, label: "x" }), countOpenReports: vi.fn().mockResolvedValue(0), createReport: vi.fn().mockResolvedValue({ id: "r1" }),
    listReports: vi.fn().mockResolvedValue({ items: [], total: 0 }), findReport: vi.fn().mockResolvedValue({ id: "r1", status: "open", targetType: "news", targetId: "n1" }),
    resolveReport: vi.fn().mockResolvedValue(true), ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), now: () => new Date("2026-12-10T05:00:00.000Z") };
}

describe("slugs", () => {
  it("normalizes titles", () => {
    expect(c.slugify("Ujian Tengah Semester: Jadwal & Ruang!")).toBe("ujian-tengah-semester-jadwal-ruang");
    expect(c.slugify("  Çafé Résumé  ")).toBe("cafe-resume");
    expect(c.slugify("!!!")).toBe("berita");
    expect(c.slugify("a".repeat(100)).length).toBe(60);
  });
});

describe("reading", () => {
  it("hides drafts: only published articles are found", async () => {
    await expect(c.getNews(student, "draft", deps())).rejects.toMatchObject({ status: 404 });
    const published = deps({ findPublishedBySlug: vi.fn().mockResolvedValue({ ...news, publishedAt: "x" }) });
    await expect(c.getNews(student, "uts-dimulai", published)).resolves.toBeDefined();
  });
});

describe("CMS", () => {
  it("is admin only", async () => {
    for (const role of ["student", "assistant", "lecturer"] as const) {
      const a = { id: "x", role };
      await expect(c.listAdminNews(a, { page: 1, limit: 20 }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(c.createNews(a, { title: "Judul berita", summary: "Ringkasan berita", body: "Isi berita yang cukup panjang.", category: "kampus" }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(c.publishNews(a, "n1", true, deps())).rejects.toMatchObject({ status: 403 });
      await expect(c.deleteNews(a, "n1", deps())).rejects.toMatchObject({ status: 403 });
    }
  });

  it("creates drafts with a unique slug, publishing and unpublishing with audit entries", async () => {
    const d = deps({ slugExists: vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false) });
    await c.createNews(admin, { title: "UTS dimulai", summary: "Ringkasan berita", body: "Isi berita yang cukup panjang.", category: "akademik" }, d);
    expect(d.repository.create).toHaveBeenCalledWith(expect.objectContaining({ slug: "uts-dimulai-2" }), "a1");
    const p = deps();
    await c.publishNews(admin, "n1", true, p);
    expect(p.repository.setPublished).toHaveBeenCalledWith("n1", true, new Date("2026-12-10T05:00:00.000Z"));
    expect(p.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "news.published" }));
    const again = deps({ findAdmin: vi.fn().mockResolvedValue({ ...news, status: "published" }) });
    await c.publishNews(admin, "n1", true, again);
    expect(again.repository.setPublished).not.toHaveBeenCalled();
  });

  it("retries after a slug race and validates input", async () => {
    const d = deps({ create: vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(news) });
    await expect(c.createNews(admin, { title: "UTS dimulai", summary: "Ringkasan berita", body: "Isi berita yang cukup panjang.", category: "akademik" }, d)).resolves.toBeDefined();
    expect(newsCreateSchema.safeParse({ title: "Pendek", summary: "x", body: "y", category: "kampus" }).success).toBe(false);
    expect(newsCreateSchema.safeParse({ title: "Judul berita", summary: "Ringkasan berita", body: "Isi berita yang cukup panjang.", category: "gosip" }).success).toBe(false);
  });
});

describe("reports", () => {
  it("lets any user report existing content once, without leaking duplicates", async () => {
    await expect(c.fileReport(student, { targetType: "news", targetId: "n1", reason: "spam" }, deps())).resolves.toEqual({ id: "r1", duplicate: false });
    await expect(c.fileReport(student, { targetType: "news", targetId: "n1", reason: "spam" }, deps({ createReport: vi.fn().mockResolvedValue(null) }))).resolves.toEqual({ id: null, duplicate: true });
    await expect(c.fileReport(student, { targetType: "news", targetId: "x", reason: "spam" }, deps({ targetLabel: vi.fn().mockResolvedValue({ exists: false, label: null }) }))).rejects.toMatchObject({ status: 404 });
    await expect(c.fileReport(student, { targetType: "user", targetId: "s1", reason: "abuse" }, deps())).rejects.toMatchObject({ status: 400 });
    await expect(c.fileReport(student, { targetType: "news", targetId: "n1", reason: "spam" }, deps({ countOpenReports: vi.fn().mockResolvedValue(c.MAX_OPEN_REPORTS_PER_USER) }))).rejects.toMatchObject({ status: 409 });
    expect(reportCreateSchema.safeParse({ targetType: "news", targetId: "n1", reason: "boring" }).success).toBe(false);
  });

  it("is moderated by admins only, once, and takedown unpublishes news", async () => {
    for (const role of ["student", "lecturer"] as const) {
      await expect(c.listReports({ id: "x", role }, { page: 1, limit: 20 }, deps())).rejects.toMatchObject({ status: 403 });
      await expect(c.resolveReport({ id: "x", role }, "r1", { action: "dismiss" }, deps())).rejects.toMatchObject({ status: 403 });
    }
    const d = deps();
    await expect(c.resolveReport(admin, "r1", { action: "takedown", note: "Menyesatkan" }, d)).resolves.toEqual({ id: "r1", status: "resolved" });
    expect(d.repository.setPublished).toHaveBeenCalledWith("n1", false, expect.any(Date));
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "report.takedown" }));
    await expect(c.resolveReport(admin, "r1", { action: "dismiss" }, deps({ findReport: vi.fn().mockResolvedValue({ id: "r1", status: "resolved", targetType: "news", targetId: "n1" }) }))).rejects.toMatchObject({ status: 409 });
    await expect(c.resolveReport(admin, "r1", { action: "takedown" }, deps({ findReport: vi.fn().mockResolvedValue({ id: "r1", status: "open", targetType: "user", targetId: "u1" }) }))).rejects.toMatchObject({ status: 400 });
    await expect(c.resolveReport(admin, "r1", { action: "dismiss" }, deps({ resolveReport: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 409 });
  });

  it("passes the reporter to the target lookup and refuses reports about your own content", async () => {
    const d = deps({ targetLabel: vi.fn().mockResolvedValue({ exists: true, label: "x", ownerId: "s1" }) });
    await expect(c.fileReport(student, { targetType: "message", targetId: "m1", reason: "spam" }, d)).rejects.toMatchObject({ status: 400 });
    expect(d.repository.targetLabel).toHaveBeenCalledWith("message", "m1", "s1");
  });

  it("takes down messages and files through their owners' hooks, and refuses types without one", async () => {
    const hideMessage = vi.fn().mockResolvedValue(undefined);
    const removeMedia = vi.fn().mockResolvedValue(undefined);
    const base = { ...deps({ findReport: vi.fn().mockResolvedValue({ id: "r1", status: "open", targetType: "message", targetId: "m9" }) }), hideMessage, removeMedia };
    await c.resolveReport(admin, "r1", { action: "takedown" }, base);
    expect(hideMessage).toHaveBeenCalledWith(admin, "m9");
    const media = { ...base, repository: { ...base.repository, findReport: vi.fn().mockResolvedValue({ id: "r2", status: "open", targetType: "media", targetId: "f1" }) } };
    await c.resolveReport(admin, "r2", { action: "takedown" }, media);
    expect(removeMedia).toHaveBeenCalledWith(admin, "f1");
    const user = { ...base, repository: { ...base.repository, findReport: vi.fn().mockResolvedValue({ id: "r3", status: "open", targetType: "user", targetId: "u1" }) } };
    await expect(c.resolveReport(admin, "r3", { action: "takedown" }, user)).rejects.toMatchObject({ status: 400 });
  });
});
