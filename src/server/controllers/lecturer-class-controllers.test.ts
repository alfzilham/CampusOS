import { describe, expect, it, vi } from "vitest";
import { createLecturerClassControllers } from "./lecturer-class-controllers";

function make(role: "student" | "lecturer" = "lecturer") {
  const repository = new Proxy({}, { get: (_t, name) => (name === "getOffering" ? vi.fn().mockResolvedValue({ id: "o1", code: "IF1", lecturerId: "u1", enrolledCount: 0, capacity: null }) : name === "findStudentByNpm" ? vi.fn().mockResolvedValue("s1") : name === "addToRoster" ? vi.fn().mockResolvedValue({ ok: true, entry: { enrollmentId: "e1" } }) : vi.fn().mockResolvedValue([])) });
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  return { controllers: createLecturerClassControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined) }), getActor };
}
const body = (value: unknown, method = "POST") => new Request("http://local/x", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });

describe("lecturer class controllers", () => {
  it("management needs a web session scope, announcements are readable with academic:read", async () => {
    const { controllers, getActor } = make();
    await controllers.list(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
    await controllers.announcements(new Request("http://local/x"), { offeringId: "o1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:read"]);
  });

  it("validates bodies strictly", async () => {
    const { controllers } = make();
    expect((await controllers.addStudent(body({ npm: "2211010123" }), { offeringId: "o1" })).status).toBe(200);
    expect((await controllers.addStudent(body({ npm: "abc" }), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.addStudent(body({ npm: "2211010123", extra: 1 }), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.update(body({}, "PATCH"), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.update(body({ capacity: 0 }, "PATCH"), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.postAnnouncement(body({ title: "x", body: "y" }), { offeringId: "o1" })).status).toBe(400);
  });

  it("refuses students on management endpoints", async () => {
    const { controllers } = make("student");
    expect((await controllers.list(new Request("http://local/x"))).status).toBe(403);
    expect((await controllers.rotateCode(body({}), { offeringId: "o1" })).status).toBe(403);
    expect((await controllers.removeStudent(body({}, "DELETE"), { offeringId: "o1", enrollmentId: "e1" })).status).toBe(403);
  });
});
