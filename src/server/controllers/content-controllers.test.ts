import { describe, expect, it, vi } from "vitest";
import { createContentControllers } from "./content-controllers";

function make(role: "student" | "admin" = "student") {
  const repository = new Proxy({}, { get: (_t, n) => (n === "listPublished" || n === "listAdmin" || n === "listReports" ? vi.fn().mockResolvedValue({ items: [], total: 0 }) : n === "findPublishedBySlug" ? vi.fn().mockResolvedValue(null) : n === "findAdmin" ? vi.fn().mockResolvedValue({ id: "n1", status: "draft" }) : n === "targetLabel" ? vi.fn().mockResolvedValue({ exists: true, label: "x" }) : n === "countOpenReports" ? vi.fn().mockResolvedValue(0) : n === "createReport" ? vi.fn().mockResolvedValue({ id: "r1" }) : n === "slugExists" ? vi.fn().mockResolvedValue(false) : n === "create" ? vi.fn().mockResolvedValue({ id: "n1" }) : vi.fn().mockResolvedValue(true)) });
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  return { controllers: createContentControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined) }), getActor };
}
const body = (v: unknown, method = "POST") => new Request("http://local/x", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });
const ARTICLE = { title: "UTS dimulai pekan depan", summary: "Jadwal ujian tengah semester", body: "Ujian tengah semester dimulai pekan depan di semua fakultas.", category: "akademik" };

describe("content controllers", () => {
  it("reads with academic:read, files reports with academic:write, and uses a web-only scope for the CMS", async () => {
    const { controllers, getActor } = make();
    await controllers.list(new Request("http://local/x?category=kampus"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:read"]);
    await controllers.report(body({ targetType: "news", targetId: "n1", reason: "spam" }));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:write"]);
    await controllers.adminList(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
  });

  it("validates queries and bodies", async () => {
    const { controllers } = make("admin");
    expect((await controllers.list(new Request("http://local/x?category=gosip"))).status).toBe(400);
    expect((await controllers.list(new Request("http://local/x?limit=500"))).status).toBe(400);
    expect((await controllers.create(body(ARTICLE))).status).toBe(200);
    expect((await controllers.create(body({ ...ARTICLE, status: "published" }))).status).toBe(400);
    expect((await controllers.update(body({}, "PATCH"), { newsId: "n1" })).status).toBe(400);
    expect((await controllers.resolve(body({ action: "ban" }), { reportId: "r1" })).status).toBe(400);
    expect((await controllers.report(body({ targetType: "news", targetId: "n1", reason: "boring" }))).status).toBe(400);
  });

  it("keeps the CMS and moderation away from non-admins and drafts away from readers", async () => {
    const { controllers } = make("student");
    expect((await controllers.create(body(ARTICLE))).status).toBe(403);
    expect((await controllers.publish(body({}), { newsId: "n1" })).status).toBe(403);
    expect((await controllers.reports(new Request("http://local/x"))).status).toBe(403);
    expect((await controllers.get(new Request("http://local/x"), { slug: "draft-article" })).status).toBe(404);
  });
});
