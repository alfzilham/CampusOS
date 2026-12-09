import type { AdvisorConsultationDto, ConsultationCreate, ConsultationDto, ConsultationStatusDto, ConsultationStatusQuery, ConsultationUpdate, FinalProjectDto, ProjectDecision, ProjectLogInput, ProjectProposal, SupervisedProjectDto } from "../models/guidance-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface GuidanceActor { id: string; role: AppRole }

/** Students may keep at most this many consultations open (requested or scheduled) at once. */
export const MAX_OPEN_CONSULTATIONS = 3;

export interface GuidanceRepository {
  findStudentContext(studentId: string): Promise<{ hasProfile: boolean; advisorId: string | null } | null>;
  countOpenConsultations(studentId: string): Promise<number>;
  createConsultation(studentId: string, advisorId: string, input: ConsultationCreate): Promise<ConsultationDto>;
  listOwnConsultations(studentId: string): Promise<ConsultationDto[]>;
  listAdvisorConsultations(advisorId: string, status: ConsultationStatusDto | null): Promise<AdvisorConsultationDto[]>;
  findConsultation(id: string): Promise<{ id: string; studentId: string; advisorId: string; status: ConsultationStatusDto } | null>;
  updateConsultation(id: string, from: ConsultationStatusDto, patch: { status: ConsultationStatusDto; scheduledAt?: Date | null; note?: string | null }): Promise<boolean>;

  getOwnProject(studentId: string): Promise<FinalProjectDto | null>;
  findProjectRow(by: { studentId: string } | { id: string }): Promise<{ id: string; studentId: string; supervisorId: string | null; status: string } | null>;
  saveProposal(studentId: string, input: ProjectProposal, supervisorId: string | null, resubmit: boolean): Promise<FinalProjectDto>;
  listSupervised(supervisorId: string): Promise<SupervisedProjectDto[]>;
  setProjectStatus(id: string, from: string, to: "APPROVED" | "REJECTED" | "COMPLETED", note: string | null): Promise<boolean>;
  addProjectLog(projectId: string, authorId: string, authorRole: "student" | "supervisor", input: { summary: string; entryDate: string }): Promise<void>;

  isLecturer(userId: string): Promise<boolean>;
  setAdvisor(studentId: string, advisorId: string): Promise<boolean>;
  setSupervisor(projectId: string, supervisorId: string): Promise<boolean>;
}

export interface GuidanceDependencies { repository: GuidanceRepository; audit(event: AuditEventInput): Promise<void>; now?: () => Date }

const notFound = (what: string) => new AppError("NOT_FOUND", 404, `${what} not found.`);
const studentOnly = (actor: GuidanceActor) => requirePermission(actor, "enrollment:self");

// ---- Consultations (student side)
export async function listOwnConsultations(actor: GuidanceActor, deps: GuidanceDependencies) {
  studentOnly(actor);
  return deps.repository.listOwnConsultations(actor.id);
}

export async function requestConsultation(actor: GuidanceActor, input: ConsultationCreate, deps: GuidanceDependencies) {
  studentOnly(actor);
  const context = await deps.repository.findStudentContext(actor.id);
  if (!context?.hasProfile) throw new AppError("CONFLICT", 409, "Lengkapi profil terlebih dahulu.");
  if (!context.advisorId) throw new AppError("CONFLICT", 409, "Belum ada dosen pembimbing akademik yang ditetapkan untuk Anda.");
  if ((await deps.repository.countOpenConsultations(actor.id)) >= MAX_OPEN_CONSULTATIONS) {
    throw new AppError("CONFLICT", 409, `Maksimal ${MAX_OPEN_CONSULTATIONS} konsultasi yang sedang berjalan.`);
  }
  const created = await deps.repository.createConsultation(actor.id, context.advisorId, input);
  await deps.audit({ actor, action: "consultation.requested", targetType: "consultation", targetId: created.id });
  return created;
}

export async function cancelOwnConsultation(actor: GuidanceActor, id: string, deps: GuidanceDependencies) {
  studentOnly(actor);
  const row = await deps.repository.findConsultation(id);
  if (!row || row.studentId !== actor.id) throw notFound("Consultation");
  if (row.status !== "requested" && row.status !== "scheduled") throw new AppError("CONFLICT", 409, "Konsultasi ini tidak dapat dibatalkan.");
  if (!(await deps.repository.updateConsultation(id, row.status, { status: "cancelled" }))) throw new AppError("CONFLICT", 409, "Status konsultasi telah berubah.");
  return { id, status: "cancelled" as const };
}

// ---- Consultations (advisor side)
export async function listAdvisorConsultations(actor: GuidanceActor, query: ConsultationStatusQuery, deps: GuidanceDependencies) {
  requirePermission(actor, "advising:self");
  return deps.repository.listAdvisorConsultations(actor.id, query.status ?? null);
}

const NEXT: Record<ConsultationStatusDto, readonly ConsultationStatusDto[]> = {
  requested: ["scheduled", "cancelled"], scheduled: ["scheduled", "completed", "cancelled"], completed: [], cancelled: [],
};

export async function updateConsultation(actor: GuidanceActor, id: string, input: ConsultationUpdate, deps: GuidanceDependencies) {
  requirePermission(actor, "advising:self");
  const row = await deps.repository.findConsultation(id);
  if (!row || row.advisorId !== actor.id) throw notFound("Consultation");
  if (!NEXT[row.status].includes(input.status)) throw new AppError("CONFLICT", 409, "Perubahan status tidak diizinkan.");
  if (input.status === "scheduled" && new Date(input.scheduledAt!) < (deps.now?.() ?? new Date())) throw new AppError("INVALID_REQUEST", 400, "Jadwal harus di masa depan.");
  const ok = await deps.repository.updateConsultation(id, row.status, { status: input.status, scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined, note: input.note ?? null });
  if (!ok) throw new AppError("CONFLICT", 409, "Status konsultasi telah berubah.");
  await deps.audit({ actor, action: `consultation.${input.status}`, targetType: "consultation", targetId: id });
  return { id, status: input.status };
}

// ---- Final project (student side)
export async function getOwnProject(actor: GuidanceActor, deps: GuidanceDependencies) {
  studentOnly(actor);
  return deps.repository.getOwnProject(actor.id);
}

export async function proposeProject(actor: GuidanceActor, input: ProjectProposal, deps: GuidanceDependencies) {
  studentOnly(actor);
  const context = await deps.repository.findStudentContext(actor.id);
  if (!context?.hasProfile) throw new AppError("CONFLICT", 409, "Lengkapi profil terlebih dahulu.");
  const existing = await deps.repository.findProjectRow({ studentId: actor.id });
  if (existing && existing.status !== "REJECTED") throw new AppError("CONFLICT", 409, "Anda sudah memiliki usulan tugas akhir.");
  const saved = await deps.repository.saveProposal(actor.id, input, context.advisorId, Boolean(existing));
  await deps.audit({ actor, action: "final_project.proposed", targetType: "final_project", targetId: saved.id });
  return saved;
}

export async function addStudentLog(actor: GuidanceActor, input: ProjectLogInput, deps: GuidanceDependencies) {
  studentOnly(actor);
  const project = await deps.repository.findProjectRow({ studentId: actor.id });
  if (!project) throw notFound("Final project");
  if (project.status !== "APPROVED") throw new AppError("CONFLICT", 409, "Catatan bimbingan hanya dapat ditambahkan setelah usulan disetujui.");
  await deps.repository.addProjectLog(project.id, actor.id, "student", { summary: input.summary, entryDate: input.entryDate ?? (deps.now?.() ?? new Date()).toISOString().slice(0, 10) });
  return { projectId: project.id };
}

// ---- Final project (supervisor side)
export async function listSupervised(actor: GuidanceActor, deps: GuidanceDependencies) {
  requirePermission(actor, "advising:self");
  return deps.repository.listSupervised(actor.id);
}

async function ownSupervised(actor: GuidanceActor, id: string, deps: GuidanceDependencies) {
  requirePermission(actor, "advising:self");
  const project = await deps.repository.findProjectRow({ id });
  if (!project || project.supervisorId !== actor.id) throw notFound("Final project");
  return project;
}

const TRANSITIONS = { approve: { from: "PROPOSED", to: "APPROVED" }, reject: { from: "PROPOSED", to: "REJECTED" }, complete: { from: "APPROVED", to: "COMPLETED" } } as const;

export async function decideProject(actor: GuidanceActor, id: string, input: ProjectDecision, deps: GuidanceDependencies) {
  const project = await ownSupervised(actor, id, deps);
  const rule = TRANSITIONS[input.decision];
  if (project.status !== rule.from) throw new AppError("CONFLICT", 409, "Perubahan status tidak diizinkan.");
  if (!(await deps.repository.setProjectStatus(id, rule.from, rule.to, input.note ?? null))) throw new AppError("CONFLICT", 409, "Status usulan telah berubah.");
  await deps.audit({ actor, action: `final_project.${input.decision}`, targetType: "final_project", targetId: id });
  return { id, status: rule.to.toLowerCase() };
}

export async function addSupervisorLog(actor: GuidanceActor, id: string, input: ProjectLogInput, deps: GuidanceDependencies) {
  const project = await ownSupervised(actor, id, deps);
  if (project.status !== "APPROVED") throw new AppError("CONFLICT", 409, "Catatan hanya dapat ditambahkan pada tugas akhir yang berjalan.");
  await deps.repository.addProjectLog(id, actor.id, "supervisor", { summary: input.summary, entryDate: input.entryDate ?? (deps.now?.() ?? new Date()).toISOString().slice(0, 10) });
  return { projectId: id };
}

// ---- Admin assignment
export async function assignAdvisor(actor: GuidanceActor, studentId: string, advisorId: string, deps: GuidanceDependencies) {
  requirePermission(actor, "user:manage");
  if (!(await deps.repository.isLecturer(advisorId))) throw new AppError("INVALID_REQUEST", 400, "Pembimbing harus berperan dosen.");
  if (!(await deps.repository.setAdvisor(studentId, advisorId))) throw notFound("Student profile");
  await deps.audit({ actor, action: "advisor.assigned", targetType: "user", targetId: studentId, metadata: { advisorId } });
  return { studentId, advisorId };
}

export async function assignSupervisor(actor: GuidanceActor, projectId: string, supervisorId: string, deps: GuidanceDependencies) {
  requirePermission(actor, "user:manage");
  if (!(await deps.repository.isLecturer(supervisorId))) throw new AppError("INVALID_REQUEST", 400, "Pembimbing harus berperan dosen.");
  if (!(await deps.repository.setSupervisor(projectId, supervisorId))) throw notFound("Final project");
  await deps.audit({ actor, action: "supervisor.assigned", targetType: "final_project", targetId: projectId, metadata: { supervisorId } });
  return { projectId, supervisorId };
}
