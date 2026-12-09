import { describe, expect, it, vi } from "vitest";
import * as a from "./assignment-service";

const now = new Date("2026-12-10T05:00:00.000Z");
const dto = { id: "a1", offeringId: "o1", title: "Latihan 1", instructions: "Kerjakan soal", category: "Tugas", points: 100, dueAt: "2026-12-20T00:00:00.000Z", allowLate: false, createdAt: "x" };
const lecturer = { id: "l1", role: "lecturer" as const };
const student = { id: "s1", role: "student" as const };

function deps(over: Partial<a.AssignmentRepository> = {}): a.AssignmentDependencies & { repository: a.AssignmentRepository } {
  const repository: a.AssignmentRepository = {
    findOfferingOwner: vi.fn().mockResolvedValue({ id: "o1", code: "IF1", lecturerId: "l1" }),
    create: vi.fn().mockResolvedValue({ assignment: dto, students: 12 }), list: vi.fn().mockResolvedValue([]),
    find: vi.fn().mockResolvedValue({ ...dto, lecturerId: "l1" }), update: vi.fn().mockResolvedValue(undefined), remove: vi.fn().mockResolvedValue(undefined),
    detail: vi.fn().mockResolvedValue({ assignment: dto, entries: [{ student: { id: "s1", name: "B", npm: "1" }, submission: { body: "x", submittedAt: "x", late: false, score: 80, feedback: null, gradedAt: "x" } }] }),
    findOwnTaskAssignment: vi.fn().mockResolvedValue({ assignmentId: "a1", dueAt: new Date("2026-12-20T00:00:00Z"), allowLate: false }),
    findSubmission: vi.fn().mockResolvedValue({ body: "x", submittedAt: "x", late: false, score: null, feedback: null, gradedAt: null, attachments: [] }),
    attachmentsUsable: vi.fn().mockResolvedValue(true),
    saveSubmission: vi.fn().mockResolvedValue({ body: "x", submittedAt: "x", late: false, score: null, feedback: null, gradedAt: null, attachments: [] }),
    isEnrolled: vi.fn().mockResolvedValue(true), grade: vi.fn().mockResolvedValue(true), notifyGrade: vi.fn().mockResolvedValue(undefined),
    ...over,
  };
  return { repository, audit: vi.fn().mockResolvedValue(undefined), now: () => now };
}

describe("assignment authoring", () => {
  it("lets the class lecturer or admin create, rejecting past due dates", async () => {
    const d = deps();
    const input = { title: "Latihan 1", instructions: "Kerjakan soal", category: "Tugas", allowLate: false, dueAt: "2026-12-20T00:00:00.000Z", points: 100 };
    await expect(a.createAssignment(lecturer, "o1", input, d)).resolves.toBe(dto);
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "assignment.created", metadata: { offeringId: "o1", students: 12 } }));
    await expect(a.createAssignment(lecturer, "o1", { ...input, dueAt: "2026-12-01T00:00:00.000Z" }, deps())).rejects.toMatchObject({ status: 400 });
    await expect(a.createAssignment({ id: "ad", role: "admin" }, "o1", input, deps())).resolves.toBeDefined();
  });

  it("hides other lecturers' classes and denies students and assistants", async () => {
    const input = { title: "Latihan 1", instructions: "Kerjakan soal", category: "Tugas", allowLate: false };
    await expect(a.createAssignment({ id: "l2", role: "lecturer" }, "o1", input, deps())).rejects.toMatchObject({ status: 404 });
    await expect(a.getAssignmentDetail({ id: "l2", role: "lecturer" }, "a1", deps())).rejects.toMatchObject({ status: 404 });
    for (const role of ["student", "assistant"] as const) await expect(a.listAssignments({ id: "x", role }, "o1", deps())).rejects.toMatchObject({ status: 403 });
  });

  it("does not shrink max points below an existing grade", async () => {
    await expect(a.updateAssignment(lecturer, "a1", { points: 50 }, deps())).rejects.toMatchObject({ status: 409 });
    const d = deps();
    await expect(a.updateAssignment(lecturer, "a1", { title: "Baru" }, d)).resolves.not.toHaveProperty("lecturerId");
    expect(d.repository.update).toHaveBeenCalledWith("a1", { title: "Baru" });
  });
});

describe("grading", () => {
  it("grades only submitted work within the max points, notifying the student", async () => {
    const d = deps();
    await expect(a.gradeSubmission(lecturer, "a1", "s1", { score: 90, feedback: "Bagus" }, d)).resolves.toMatchObject({ score: 90 });
    expect(d.repository.notifyGrade).toHaveBeenCalledWith("a1", "s1", "Latihan 1");
    await expect(a.gradeSubmission(lecturer, "a1", "s1", { score: 101 }, deps())).rejects.toMatchObject({ status: 400 });
    await expect(a.gradeSubmission(lecturer, "a1", "s1", { score: 50 }, deps({ findSubmission: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 409 });
    await expect(a.gradeSubmission({ id: "l2", role: "lecturer" }, "a1", "s1", { score: 50 }, deps())).rejects.toMatchObject({ status: 404 });
  });

  it("keeps the grade even if the notification fails", async () => {
    await expect(a.gradeSubmission(lecturer, "a1", "s1", { score: 90 }, deps({ notifyGrade: vi.fn().mockRejectedValue(new Error("x")) }))).resolves.toBeDefined();
  });
});

describe("student submissions", () => {
  it("resolves through the student's own task, so other tasks and legacy tasks are 404", async () => {
    const d = deps();
    await a.submitOwn(student, "t1", { body: "x", attachmentIds: [] }, d);
    expect(d.repository.findOwnTaskAssignment).toHaveBeenCalledWith("s1", "t1");
    await expect(a.submitOwn(student, "t-other", { body: "x", attachmentIds: [] }, deps({ findOwnTaskAssignment: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
    await expect(a.getOwnSubmission(student, "t-other", deps({ findOwnTaskAssignment: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 404 });
  });

  it("enforces the deadline unless late work is allowed, and flags late work", async () => {
    const past = { assignmentId: "a1", dueAt: new Date("2026-12-01T00:00:00Z"), allowLate: false };
    await expect(a.submitOwn(student, "t1", { body: "x", attachmentIds: [] }, deps({ findOwnTaskAssignment: vi.fn().mockResolvedValue(past) }))).rejects.toMatchObject({ status: 409 });
    const d = deps({ findOwnTaskAssignment: vi.fn().mockResolvedValue({ ...past, allowLate: true }) });
    await a.submitOwn(student, "t1", { body: "x", attachmentIds: [] }, d);
    expect(d.repository.saveSubmission).toHaveBeenCalledWith("a1", "s1", "x", true, now, []);
  });

  it("refuses to change graded work and is for students and assistants only", async () => {
    await expect(a.submitOwn(student, "t1", { body: "x", attachmentIds: [] }, deps({ saveSubmission: vi.fn().mockResolvedValue(null) }))).rejects.toMatchObject({ status: 409 });
    for (const role of ["lecturer", "admin"] as const) await expect(a.submitOwn({ id: "x", role }, "t1", { body: "x", attachmentIds: [] }, deps())).rejects.toMatchObject({ status: 403 });
  });

  it("rejects attachments the student cannot use and passes valid ones through", async () => {
    await expect(a.submitOwn(student, "t1", { body: "x", attachmentIds: ["m1"] }, deps({ attachmentsUsable: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 400 });
    const d = deps();
    await a.submitOwn(student, "t1", { body: "x", attachmentIds: ["m1"] }, d);
    expect(d.repository.saveSubmission).toHaveBeenCalledWith("a1", "s1", "x", expect.any(Boolean), expect.any(Date), ["m1"]);
  });
});
