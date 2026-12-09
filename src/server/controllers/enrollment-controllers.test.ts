import { describe, expect, it, vi } from "vitest";
import { AppError } from "../services/app-error";
import { createEnrollmentControllers } from "./enrollment-controllers";

const offering = { id: "o1", semesterId: "sem1", code: "IF101", title: "A", section: "A", sks: 3, lecturerName: null, room: null, capacity: null, enrolledCount: 0, archived: false, meetings: [] };
const target = { id: "o1", semesterId: "sem1", code: "IF101", sks: 3, capacity: null, archived: false, krsOpensAt: new Date(0), krsClosesAt: new Date("2999-01-01") };

function make(role: "student" | "lecturer" = "student", http: Record<string, unknown> = {}) {
  const repository = {
    listSemesters: vi.fn().mockResolvedValue([]), listOfferings: vi.fn().mockResolvedValue({ items: [offering], total: 1 }), findOffering: vi.fn().mockResolvedValue(offering),
    findActiveSemesterId: vi.fn().mockResolvedValue("sem1"), listOwnEnrollments: vi.fn().mockResolvedValue([]), findEnrollTarget: vi.fn().mockResolvedValue(target),
    findOwnEnrollment: vi.fn().mockResolvedValue(null), studentLoad: vi.fn().mockResolvedValue({ sks: 0, sameCourse: false, alreadyEnrolledHere: false }),
    createEnrollment: vi.fn().mockResolvedValue({ ok: true, enrollment: { id: "e1", status: "enrolled", enrolledAt: "x", offering } }), markDropped: vi.fn(),
  };
  const getActor = vi.fn().mockResolvedValue({ id: "s1", role });
  const controllers = createEnrollmentControllers({ getActor, assertMutationOrigin: vi.fn(), ...http } as never, { repository });
  return { controllers, repository, getActor };
}
const post = (body: unknown) => new Request("http://local/x", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

describe("enrollment controllers", () => {
  it("lists the catalog with pagination and the read scope", async () => {
    const { controllers, getActor } = make();
    const response = await controllers.offerings(new Request("http://local/x?q=if&limit=10"));
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["academic:read"]);
    expect((await response.json()).meta.pagination).toMatchObject({ limit: 10, total: 1 });
    expect((await controllers.offerings(new Request("http://local/x?limit=1000"))).status).toBe(400);
  });

  it("never exposes join codes in catalog data", async () => {
    const { controllers } = make();
    expect(JSON.stringify(await (await controllers.offering(new Request("http://local/x"), { offeringId: "o1" })).json())).not.toMatch(/joinCode/i);
  });

  it("enrolls with the write scope, an id or join code, and rejects ambiguous bodies", async () => {
    const { controllers, getActor, repository } = make();
    expect((await controllers.enroll(post({ offeringId: "o1" }))).status).toBe(200);
    expect(getActor).toHaveBeenCalledWith(expect.any(Request), ["academic:write"]);
    expect((await controllers.enroll(post({ joinCode: "abcd1234" }))).status).toBe(200);
    expect((await controllers.enroll(post({ offeringId: "o1", joinCode: "abcd1234" }))).status).toBe(400);
    expect((await controllers.enroll(post({ studentId: "victim", offeringId: "o1" }))).status).toBe(400);
    expect(repository.createEnrollment).toHaveBeenCalledTimes(2);
    expect(repository.createEnrollment.mock.calls.every(([studentId]) => studentId === "s1")).toBe(true);
  });

  it("denies lecturers and cross-origin writes", async () => {
    expect((await make("lecturer").controllers.enroll(post({ offeringId: "o1" }))).status).toBe(403);
    const blocked = make("student", { assertMutationOrigin: () => { throw new AppError("FORBIDDEN", 403, "no"); } });
    expect((await blocked.controllers.drop(new Request("http://local/x", { method: "DELETE" }), { enrollmentId: "e1" })).status).toBe(403);
  });

  it("hides another student's enrollment on drop", async () => {
    const { controllers, repository } = make();
    expect((await controllers.drop(new Request("http://local/x", { method: "DELETE" }), { enrollmentId: "victim" })).status).toBe(404);
    expect(repository.findOwnEnrollment).toHaveBeenCalledWith("s1", "victim");
  });
});
