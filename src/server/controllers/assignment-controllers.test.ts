import { describe, expect, it, vi } from "vitest";
import { createAssignmentControllers } from "./assignment-controllers";

function make(role: "student" | "lecturer" = "student") {
  const repository = new Proxy({}, { get: (_t, n) => (n === "findOfferingOwner" ? vi.fn().mockResolvedValue({ id: "o1", code: "IF1", lecturerId: "u1" }) : n === "create" ? vi.fn().mockResolvedValue({ assignment: { id: "a1" }, students: 0 }) : n === "find" ? vi.fn().mockResolvedValue({ id: "a1", offeringId: "o1", title: "T", points: 100, lecturerId: "u1" }) : n === "findOwnTaskAssignment" ? vi.fn().mockResolvedValue({ assignmentId: "a1", dueAt: null, allowLate: false }) : n === "saveSubmission" ? vi.fn().mockResolvedValue({ body: "x" }) : vi.fn().mockResolvedValue(null)) });
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  return { controllers: createAssignmentControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined) }), getActor };
}
const body = (v: unknown, method = "POST") => new Request("http://local/x", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });

describe("assignment controllers", () => {
  it("uses mobile scopes for student reads and writes and a web-only scope for staff", async () => {
    const { controllers, getActor } = make();
    await controllers.submission(new Request("http://local/x"), { taskId: "t1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["tasks:read"]);
    await controllers.submit(body({ body: "Jawaban" }, "PUT"), { taskId: "t1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:write"]);
    await controllers.list(new Request("http://local/x"), { offeringId: "o1" });
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
  });

  it("validates assignment and grade bodies", async () => {
    const { controllers } = make("lecturer");
    expect((await controllers.create(body({ title: "Latihan 1", instructions: "Kerjakan soal" }), { offeringId: "o1" })).status).toBe(200);
    expect((await controllers.create(body({ title: "x", instructions: "y" }), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.create(body({ title: "Latihan 1", instructions: "Kerjakan soal", createdById: "x" }), { offeringId: "o1" })).status).toBe(400);
    expect((await controllers.grade(body({ score: -1 }, "PUT"), { assignmentId: "a1", studentId: "s1" })).status).toBe(400);
    expect((await controllers.update(body({}, "PATCH"), { assignmentId: "a1" })).status).toBe(400);
  });

  it("keeps students out of staff endpoints", async () => {
    const { controllers } = make("student");
    expect((await controllers.create(body({ title: "Latihan 1", instructions: "Kerjakan soal" }), { offeringId: "o1" })).status).toBe(403);
    expect((await controllers.grade(body({ score: 5 }, "PUT"), { assignmentId: "a1", studentId: "s1" })).status).toBe(403);
  });
});
