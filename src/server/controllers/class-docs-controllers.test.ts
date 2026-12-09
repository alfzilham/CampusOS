import { describe, expect, it, vi } from "vitest";
import { createClassDocsControllers } from "./class-docs-controllers";

function make(role: "student" | "lecturer" | "admin" = "student") {
  const repository = {
    findAccess: vi.fn().mockResolvedValue({ lecturerId: "u1", enrolled: true }), getRps: vi.fn().mockResolvedValue(null), upsertRps: vi.fn().mockResolvedValue({}),
    getContract: vi.fn().mockResolvedValue(null), upsertContract: vi.fn().mockResolvedValue({}), listCalendar: vi.fn().mockResolvedValue([]),
    createCalendarEvent: vi.fn().mockResolvedValue({ id: "c1" }), deleteCalendarEvent: vi.fn().mockResolvedValue(true),
  };
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  return { controllers: createClassDocsControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository, audit: vi.fn().mockResolvedValue(undefined) }), repository, getActor };
}
const put = (body: unknown) => new Request("http://local/x", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("class docs controllers", () => {
  it("reads with academic:read and treats a missing RPS as null", async () => {
    const { controllers, getActor } = make();
    const res = await controllers.rps(new Request("http://local/x"), { offeringId: "o1" });
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["academic:read"]);
    expect((await res.json()).data).toBeNull();
  });

  it("validates the calendar query and returns events", async () => {
    const { controllers } = make();
    expect((await controllers.calendar(new Request("http://local/x?from=2026-12-01&to=2026-12-31"))).status).toBe(200);
    expect((await controllers.calendar(new Request("http://local/x?from=2026-12-31&to=2026-12-01"))).status).toBe(400);
    expect((await controllers.calendar(new Request("http://local/x?from=garbage"))).status).toBe(400);
  });

  it("saves RPS for the lecturer and rejects invalid bodies", async () => {
    const { controllers, repository } = make("lecturer");
    const body = { objectives: "Memahami dasar algoritma", weeks: [{ week: 1, topic: "Pengantar" }] };
    expect((await controllers.saveRps(put(body), { offeringId: "o1" })).status).toBe(200);
    expect(repository.upsertRps).toHaveBeenCalledWith("o1", expect.objectContaining({ references: [] }), "u1");
    expect((await controllers.saveRps(put({ ...body, extra: 1 }), { offeringId: "o1" })).status).toBe(400);
  });

  it("denies students on staff endpoints", async () => {
    const { controllers, repository } = make("student");
    expect((await controllers.saveRps(put({ objectives: "Memahami dasar", weeks: [{ week: 1, topic: "Pengantar" }] }), { offeringId: "o1" })).status).toBe(403);
    expect((await controllers.createEvent(put({ title: "UTS", startsOn: "2026-12-14" }))).status).toBe(403);
    expect(repository.upsertRps).not.toHaveBeenCalled();
    expect(repository.createCalendarEvent).not.toHaveBeenCalled();
  });
});
