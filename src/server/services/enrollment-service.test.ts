import { describe, expect, it, vi } from "vitest";
import { dropEnrollment, enroll, getKrs, MAX_SKS_PER_SEMESTER, type EnrollmentDependencies, type EnrollmentRepository, type EnrollTarget } from "./enrollment-service";

const now = new Date("2026-12-10T05:00:00.000Z");
const student = { id: "s1", role: "student" as const };
const offering = { id: "o1", semesterId: "sem1", code: "IF101", title: "Algoritma", section: "A", sks: 3, lecturerName: null, room: null, capacity: null, enrolledCount: 0, archived: false, meetings: [] };
const target: EnrollTarget = { id: "o1", semesterId: "sem1", code: "IF101", sks: 3, capacity: 30, archived: false, krsOpensAt: new Date("2026-12-01T00:00:00Z"), krsClosesAt: new Date("2026-12-20T00:00:00Z") };

function deps(over: Partial<EnrollmentRepository> = {}): EnrollmentDependencies & { repository: EnrollmentRepository } {
  const repository: EnrollmentRepository = {
    listSemesters: vi.fn().mockResolvedValue([]),
    listOfferings: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    findOffering: vi.fn().mockResolvedValue(offering),
    findActiveSemesterId: vi.fn().mockResolvedValue("sem1"),
    listOwnEnrollments: vi.fn().mockResolvedValue([{ id: "e1", status: "enrolled", enrolledAt: "x", offering }, { id: "e2", status: "dropped", enrolledAt: "x", offering: { ...offering, sks: 9 } }]),
    findEnrollTarget: vi.fn().mockResolvedValue(target),
    findOwnEnrollment: vi.fn().mockResolvedValue({ id: "e1", status: "enrolled", krsOpensAt: target.krsOpensAt, krsClosesAt: target.krsClosesAt }),
    studentLoad: vi.fn().mockResolvedValue({ sks: 0, sameCourse: false, alreadyEnrolledHere: false }),
    createEnrollment: vi.fn().mockResolvedValue({ ok: true, enrollment: { id: "e1", status: "enrolled", enrolledAt: "x", offering } }),
    markDropped: vi.fn().mockResolvedValue(true),
    ...over,
  };
  return { repository, now: () => now };
}

describe("KRS enrollment rules", () => {
  it("enrolls a student by id or join code", async () => {
    const d = deps();
    await expect(enroll(student, { offeringId: "o1" }, d)).resolves.toMatchObject({ id: "e1" });
    await enroll(student, { joinCode: "ABCD1234" }, d);
    expect(d.repository.findEnrollTarget).toHaveBeenLastCalledWith({ joinCode: "ABCD1234" });
    expect(d.repository.createEnrollment).toHaveBeenCalledWith("s1", target);
  });

  it("lets only students and assistants enroll", async () => {
    for (const role of ["lecturer", "admin"] as const) {
      await expect(enroll({ id: "x", role }, { offeringId: "o1" }, deps())).rejects.toMatchObject({ status: 403 });
    }
  });

  it("treats unknown ids and join codes the same", async () => {
    await expect(enroll(student, { joinCode: "NOPE0000" }, deps({ findEnrollTarget: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
  });

  it("enforces the KRS window, archive state, duplicates and the SKS cap", async () => {
    await expect(enroll(student, { offeringId: "o1" }, { ...deps(), now: () => new Date("2026-11-01T00:00:00Z") })).rejects.toMatchObject({ status: 409 });
    await expect(enroll(student, { offeringId: "o1" }, { ...deps(), now: () => new Date("2027-01-01T00:00:00Z") })).rejects.toMatchObject({ status: 409 });
    await expect(enroll(student, { offeringId: "o1" }, deps({ findEnrollTarget: vi.fn().mockResolvedValue({ ...target, archived: true }) }))).rejects.toMatchObject({ status: 409 });
    await expect(enroll(student, { offeringId: "o1" }, deps({ studentLoad: vi.fn().mockResolvedValue({ sks: 0, sameCourse: false, alreadyEnrolledHere: true }) }))).rejects.toMatchObject({ status: 409 });
    await expect(enroll(student, { offeringId: "o1" }, deps({ studentLoad: vi.fn().mockResolvedValue({ sks: 0, sameCourse: true, alreadyEnrolledHere: false }) }))).rejects.toMatchObject({ status: 409 });
    await expect(enroll(student, { offeringId: "o1" }, deps({ studentLoad: vi.fn().mockResolvedValue({ sks: MAX_SKS_PER_SEMESTER - 2, sameCourse: false, alreadyEnrolledHere: false }) }))).rejects.toMatchObject({ status: 409 });
    await expect(enroll(student, { offeringId: "o1" }, deps({ studentLoad: vi.fn().mockResolvedValue({ sks: MAX_SKS_PER_SEMESTER - 3, sameCourse: false, alreadyEnrolledHere: false }) }))).resolves.toBeDefined();
  });

  it("reports a full class decided inside the transaction", async () => {
    await expect(enroll(student, { offeringId: "o1" }, deps({ createEnrollment: vi.fn().mockResolvedValue({ ok: false, reason: "full" }) }))).rejects.toMatchObject({ status: 409, message: expect.stringContaining("penuh") });
  });

  it("reads only the actor's KRS and totals only active enrollments", async () => {
    const d = deps();
    const krs = await getKrs(student, {}, d);
    expect(d.repository.listOwnEnrollments).toHaveBeenCalledWith("s1", "sem1");
    expect(krs).toMatchObject({ totalSks: 3, maxSks: MAX_SKS_PER_SEMESTER });
    expect(krs.enrollments).toHaveLength(1);
  });

  it("drops only the actor's own enrollment while KRS is open", async () => {
    const d = deps();
    await expect(dropEnrollment(student, "e1", d)).resolves.toEqual({ id: "e1", status: "dropped" });
    expect(d.repository.findOwnEnrollment).toHaveBeenCalledWith("s1", "e1");
    await expect(dropEnrollment(student, "other", deps({ findOwnEnrollment: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await expect(dropEnrollment(student, "e1", { ...deps(), now: () => new Date("2027-01-01T00:00:00Z") })).rejects.toMatchObject({ status: 409 });
  });
});
