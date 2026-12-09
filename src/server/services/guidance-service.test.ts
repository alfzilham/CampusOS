import { describe, expect, it, vi } from "vitest";
import { consultationUpdateSchema, projectProposalSchema } from "../models/guidance-schema";
import * as g from "./guidance-service";

const now = new Date("2026-12-10T05:00:00.000Z");
const student = { id: "s1", role: "student" as const };
const advisor = { id: "l1", role: "lecturer" as const };
const admin = { id: "a1", role: "admin" as const };
const project = { id: "p1", studentId: "s1", supervisorId: "l1", status: "PROPOSED" };

function deps(over: Partial<g.GuidanceRepository> = {}): g.GuidanceDependencies & { repository: g.GuidanceRepository } {
  const repository = {
    findStudentContext: vi.fn().mockResolvedValue({ hasProfile: true, advisorId: "l1" }),
    countOpenConsultations: vi.fn().mockResolvedValue(0),
    createConsultation: vi.fn().mockResolvedValue({ id: "c1" }),
    listOwnConsultations: vi.fn().mockResolvedValue([]), listAdvisorConsultations: vi.fn().mockResolvedValue([]),
    findConsultation: vi.fn().mockResolvedValue({ id: "c1", studentId: "s1", advisorId: "l1", status: "requested" }),
    updateConsultation: vi.fn().mockResolvedValue(true),
    getOwnProject: vi.fn().mockResolvedValue(null), findProjectRow: vi.fn().mockResolvedValue(null),
    saveProposal: vi.fn().mockResolvedValue({ id: "p1" }), listSupervised: vi.fn().mockResolvedValue([]),
    setProjectStatus: vi.fn().mockResolvedValue(true), addProjectLog: vi.fn().mockResolvedValue(undefined),
    isLecturer: vi.fn().mockResolvedValue(true), setAdvisor: vi.fn().mockResolvedValue(true), setSupervisor: vi.fn().mockResolvedValue(true),
    ...over,
  } as g.GuidanceRepository;
  return { repository, audit: vi.fn().mockResolvedValue(undefined), now: () => now };
}

describe("consultations (student)", () => {
  it("requests with the student's own advisor and audits it", async () => {
    const d = deps();
    await g.requestConsultation(student, { topic: "KRS", message: "Mohon arahan memilih mata kuliah" }, d);
    expect(d.repository.createConsultation).toHaveBeenCalledWith("s1", "l1", expect.anything());
    expect(d.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "consultation.requested" }));
  });

  it("needs a profile, an advisor and respects the open limit", async () => {
    const input = { topic: "KRS", message: "Mohon arahan memilih mata kuliah" };
    await expect(g.requestConsultation(student, input, deps({ findStudentContext: vi.fn().mockResolvedValue({ hasProfile: false, advisorId: null }) }))).rejects.toMatchObject({ status: 409 });
    await expect(g.requestConsultation(student, input, deps({ findStudentContext: vi.fn().mockResolvedValue({ hasProfile: true, advisorId: null }) }))).rejects.toMatchObject({ status: 409 });
    await expect(g.requestConsultation(student, input, deps({ countOpenConsultations: vi.fn().mockResolvedValue(g.MAX_OPEN_CONSULTATIONS) }))).rejects.toMatchObject({ status: 409 });
  });

  it("lets a student cancel only their own open consultation", async () => {
    await expect(g.cancelOwnConsultation(student, "c1", deps())).resolves.toMatchObject({ status: "cancelled" });
    await expect(g.cancelOwnConsultation({ id: "s2", role: "student" }, "c1", deps())).rejects.toMatchObject({ status: 404 });
    await expect(g.cancelOwnConsultation(student, "c1", deps({ findConsultation: vi.fn().mockResolvedValue({ id: "c1", studentId: "s1", advisorId: "l1", status: "completed" }) }))).rejects.toMatchObject({ status: 409 });
  });

  it("is for students and assistants only", async () => {
    for (const actor of [advisor, admin]) await expect(g.listOwnConsultations(actor, deps())).rejects.toMatchObject({ status: 403 });
  });
});

describe("consultations (advisor)", () => {
  it("schedules and completes only the advisor's own consultations along valid transitions", async () => {
    const d = deps();
    await expect(g.updateConsultation(advisor, "c1", { status: "scheduled", scheduledAt: "2026-12-12T03:00:00.000Z" }, d)).resolves.toMatchObject({ status: "scheduled" });
    await expect(g.updateConsultation({ id: "l2", role: "lecturer" }, "c1", { status: "cancelled" }, deps())).rejects.toMatchObject({ status: 404 });
    await expect(g.updateConsultation(advisor, "c1", { status: "completed" }, deps())).rejects.toMatchObject({ status: 409 });
    await expect(g.updateConsultation(advisor, "c1", { status: "scheduled", scheduledAt: "2026-12-01T03:00:00.000Z" }, deps())).rejects.toMatchObject({ status: 400 });
    await expect(g.updateConsultation(advisor, "c1", { status: "cancelled" }, deps({ updateConsultation: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 409 });
  });

  it("denies students and admins", async () => {
    for (const actor of [student, admin]) await expect(g.listAdvisorConsultations(actor, {}, deps())).rejects.toMatchObject({ status: 403 });
  });

  it("requires scheduledAt when scheduling", () => {
    expect(consultationUpdateSchema.safeParse({ status: "scheduled" }).success).toBe(false);
  });
});

describe("final project", () => {
  it("proposes once, defaulting the supervisor to the advisor, and allows resubmitting after rejection", async () => {
    const input = { title: "Sistem Absensi QR", abstract: "Penelitian ini membangun sistem absensi berbasis QR berputar untuk kelas." };
    const d = deps();
    await g.proposeProject(student, input, d);
    expect(d.repository.saveProposal).toHaveBeenCalledWith("s1", input, "l1", false);
    await expect(g.proposeProject(student, input, deps({ findProjectRow: vi.fn().mockResolvedValue(project) }))).rejects.toMatchObject({ status: 409 });
    const again = deps({ findProjectRow: vi.fn().mockResolvedValue({ ...project, status: "REJECTED" }) });
    await g.proposeProject(student, input, again);
    expect(again.repository.saveProposal).toHaveBeenCalledWith("s1", input, "l1", true);
    expect(projectProposalSchema.safeParse({ title: "Pendek", abstract: "terlalu singkat" }).success).toBe(false);
  });

  it("accepts student logs only for an approved project", async () => {
    await expect(g.addStudentLog(student, { summary: "Bimbingan bab 1" }, deps())).rejects.toMatchObject({ status: 404 });
    await expect(g.addStudentLog(student, { summary: "Bimbingan bab 1" }, deps({ findProjectRow: vi.fn().mockResolvedValue(project) }))).rejects.toMatchObject({ status: 409 });
    const d = deps({ findProjectRow: vi.fn().mockResolvedValue({ ...project, status: "APPROVED" }) });
    await g.addStudentLog(student, { summary: "Bimbingan bab 1" }, d);
    expect(d.repository.addProjectLog).toHaveBeenCalledWith("p1", "s1", "student", { summary: "Bimbingan bab 1", entryDate: "2026-12-10" });
  });

  it("lets only the assigned supervisor decide, along valid transitions", async () => {
    const found = deps({ findProjectRow: vi.fn().mockResolvedValue(project) });
    await expect(g.decideProject(advisor, "p1", { decision: "approve" }, found)).resolves.toEqual({ id: "p1", status: "approved" });
    expect(found.repository.setProjectStatus).toHaveBeenCalledWith("p1", "PROPOSED", "APPROVED", null);
    await expect(g.decideProject({ id: "l2", role: "lecturer" }, "p1", { decision: "approve" }, deps({ findProjectRow: vi.fn().mockResolvedValue(project) }))).rejects.toMatchObject({ status: 404 });
    await expect(g.decideProject(advisor, "p1", { decision: "complete" }, deps({ findProjectRow: vi.fn().mockResolvedValue(project) }))).rejects.toMatchObject({ status: 409 });
    await expect(g.decideProject(student, "p1", { decision: "approve" }, found)).rejects.toMatchObject({ status: 403 });
  });
});

describe("admin assignments", () => {
  it("assigns only lecturers as advisors or supervisors and only for admins", async () => {
    await expect(g.assignAdvisor(admin, "s1", "l1", deps())).resolves.toEqual({ studentId: "s1", advisorId: "l1" });
    await expect(g.assignAdvisor(admin, "s1", "x", deps({ isLecturer: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 400 });
    await expect(g.assignAdvisor(admin, "nobody", "l1", deps({ setAdvisor: vi.fn().mockResolvedValue(false) }))).rejects.toMatchObject({ status: 404 });
    await expect(g.assignSupervisor(admin, "p1", "l1", deps())).resolves.toBeDefined();
    for (const actor of [student, advisor]) {
      await expect(g.assignAdvisor(actor, "s1", "l1", deps())).rejects.toMatchObject({ status: 403 });
      await expect(g.assignSupervisor(actor, "p1", "l1", deps())).rejects.toMatchObject({ status: 403 });
    }
  });
});
