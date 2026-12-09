import { describe, expect, it, vi } from "vitest";
import { createGuidanceControllers } from "./guidance-controllers";

function make(role: "student" | "lecturer" | "admin" = "student") {
  const repository = new Proxy({}, { get: (_t, name) => (name === "findStudentContext" ? vi.fn().mockResolvedValue({ hasProfile: true, advisorId: "l1" }) : name === "countOpenConsultations" ? vi.fn().mockResolvedValue(0) : name === "createConsultation" ? vi.fn().mockResolvedValue({ id: "c1" }) : vi.fn().mockResolvedValue(null)) });
  const getActor = vi.fn().mockResolvedValue({ id: "u1", role });
  return { controllers: createGuidanceControllers({ getActor, assertMutationOrigin: vi.fn() }, { repository: repository as never, audit: vi.fn().mockResolvedValue(undefined) }), getActor };
}
const post = (body: unknown, method = "POST") => new Request("http://local/x", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("guidance controllers", () => {
  it("uses mobile-capable scopes for student actions and a web-only scope for staff", async () => {
    const { controllers, getActor } = make();
    await controllers.consultations(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:read"]);
    await controllers.requestConsultation(post({ topic: "KRS", message: "Mohon arahan pemilihan mata kuliah" }));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["academic:write"]);
    await controllers.supervised(new Request("http://local/x"));
    expect(getActor).toHaveBeenLastCalledWith(expect.any(Request), ["staff:web"]);
  });

  it("validates bodies strictly", async () => {
    const { controllers } = make();
    expect((await controllers.requestConsultation(post({ topic: "KRS", message: "Mohon arahan pemilihan mata kuliah" }))).status).toBe(200);
    expect((await controllers.requestConsultation(post({ topic: "KRS", message: "Mohon arahan pemilihan mata kuliah", advisorId: "x" }))).status).toBe(400);
    expect((await controllers.propose(post({ title: "x", abstract: "y" }))).status).toBe(400);
    expect((await controllers.studentLog(post({}))).status).toBe(400);
  });

  it("keeps staff and admin endpoints away from students", async () => {
    const { controllers } = make("student");
    expect((await controllers.advisorConsultations(new Request("http://local/x"))).status).toBe(403);
    expect((await controllers.decide(post({ decision: "approve" }), { projectId: "p1" })).status).toBe(403);
    expect((await controllers.assignAdvisor(post({ advisorId: "l1" }, "PUT"), { studentId: "s1" })).status).toBe(403);
  });

  it("lets admins assign and rejects extra keys", async () => {
    const { controllers } = make("admin");
    expect((await controllers.assignAdvisor(post({ advisorId: "l1", x: 1 }, "PUT"), { studentId: "s1" })).status).toBe(400);
  });
});
