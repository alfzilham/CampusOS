import type { AssignmentCreate, AssignmentDetailDto, AssignmentDto, AssignmentPatch, AssignmentSummaryDto, GradeInput, SubmissionDto, SubmissionInput } from "../models/assignment-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface AssignmentActor { id: string; role: AppRole }

export interface AssignmentRepository {
  findOfferingOwner(offeringId: string): Promise<{ id: string; code: string; lecturerId: string | null } | null>;
  /** Creates the assignment, one task per enrolled student and a notification for each, atomically. Returns the number of students reached. */
  create(offeringId: string, createdById: string, input: AssignmentCreate): Promise<{ assignment: AssignmentDto; students: number }>;
  list(offeringId: string): Promise<AssignmentSummaryDto[]>;
  find(assignmentId: string): Promise<(AssignmentDto & { lecturerId: string | null }) | null>;
  update(assignmentId: string, patch: AssignmentPatch): Promise<void>;
  remove(assignmentId: string): Promise<void>;
  detail(assignmentId: string): Promise<AssignmentDetailDto | null>;
  /** Resolves a task the student owns to its assignment, or null for legacy tasks and other people's tasks. */
  findOwnTaskAssignment(studentId: string, taskId: string): Promise<{ assignmentId: string; dueAt: Date | null; allowLate: boolean } | null>;
  findSubmission(assignmentId: string, studentId: string): Promise<SubmissionDto | null>;
  /** Inserts or replaces an ungraded submission and marks the student's task done. False if it was graded in the meantime. */
  saveSubmission(assignmentId: string, studentId: string, body: string, late: boolean, at: Date, attachmentIds: string[]): Promise<SubmissionDto | null>;
  /** True when every id is a live file owned by the student, meant for submissions and not attached to anyone else's work. */
  attachmentsUsable(studentId: string, assignmentId: string, ids: string[]): Promise<boolean>;
  isEnrolled(studentId: string, offeringId: string): Promise<boolean>;
  grade(assignmentId: string, studentId: string, input: GradeInput, gradedById: string, at: Date): Promise<boolean>;
  notifyGrade(assignmentId: string, studentId: string, title: string): Promise<void>;
}

export interface AssignmentDependencies { repository: AssignmentRepository; audit(event: AuditEventInput): Promise<void>; now?: () => Date }

const clock = (d: AssignmentDependencies) => d.now?.() ?? new Date();
const notFound = () => new AppError("NOT_FOUND", 404, "Assignment not found.");

async function authorizeOffering(actor: AssignmentActor, offeringId: string, deps: AssignmentDependencies) {
  requirePermission(actor, "class:manage");
  const offering = await deps.repository.findOfferingOwner(offeringId);
  if (!offering || (actor.role !== "admin" && offering.lecturerId !== actor.id)) throw new AppError("NOT_FOUND", 404, "Class not found.");
  return offering;
}

async function authorizeAssignment(actor: AssignmentActor, assignmentId: string, deps: AssignmentDependencies) {
  requirePermission(actor, "class:manage");
  const found = await deps.repository.find(assignmentId);
  if (!found || (actor.role !== "admin" && found.lecturerId !== actor.id)) throw notFound();
  return found;
}

export async function createAssignment(actor: AssignmentActor, offeringId: string, input: AssignmentCreate, deps: AssignmentDependencies) {
  await authorizeOffering(actor, offeringId, deps);
  if (input.dueAt && new Date(input.dueAt) <= clock(deps)) throw new AppError("INVALID_REQUEST", 400, "Tenggat harus di masa depan.");
  const { assignment, students } = await deps.repository.create(offeringId, actor.id, input);
  await deps.audit({ actor, action: "assignment.created", targetType: "assignment", targetId: assignment.id, metadata: { offeringId, students } });
  return assignment;
}

export async function listAssignments(actor: AssignmentActor, offeringId: string, deps: AssignmentDependencies) {
  await authorizeOffering(actor, offeringId, deps);
  return deps.repository.list(offeringId);
}

export async function getAssignmentDetail(actor: AssignmentActor, assignmentId: string, deps: AssignmentDependencies): Promise<AssignmentDetailDto> {
  await authorizeAssignment(actor, assignmentId, deps);
  const detail = await deps.repository.detail(assignmentId);
  if (!detail) throw notFound();
  return detail;
}

export async function updateAssignment(actor: AssignmentActor, assignmentId: string, patch: AssignmentPatch, deps: AssignmentDependencies) {
  const current = await authorizeAssignment(actor, assignmentId, deps);
  if (patch.points !== undefined && patch.points !== null && (await deps.repository.detail(assignmentId))?.entries.some((e) => (e.submission?.score ?? 0) > patch.points!)) {
    throw new AppError("CONFLICT", 409, "Poin maksimum lebih kecil dari nilai yang sudah diberikan.");
  }
  await deps.repository.update(assignmentId, patch);
  await deps.audit({ actor, action: "assignment.updated", targetType: "assignment", targetId: assignmentId, metadata: { offeringId: current.offeringId, fields: Object.keys(patch) } });
  const updated = await deps.repository.find(assignmentId);
  if (!updated) throw notFound();
  const { lecturerId: _l, ...dto } = updated;
  void _l;
  return dto;
}

export async function deleteAssignment(actor: AssignmentActor, assignmentId: string, deps: AssignmentDependencies) {
  const current = await authorizeAssignment(actor, assignmentId, deps);
  await deps.repository.remove(assignmentId);
  await deps.audit({ actor, action: "assignment.deleted", targetType: "assignment", targetId: assignmentId, metadata: { offeringId: current.offeringId } });
  return { id: assignmentId, deleted: true };
}

export async function gradeSubmission(actor: AssignmentActor, assignmentId: string, studentId: string, input: GradeInput, deps: AssignmentDependencies) {
  const assignment = await authorizeAssignment(actor, assignmentId, deps);
  if (assignment.points !== null && input.score > assignment.points) throw new AppError("INVALID_REQUEST", 400, `Nilai tidak boleh melebihi ${assignment.points}.`);
  const submission = await deps.repository.findSubmission(assignmentId, studentId);
  if (!submission) throw new AppError("CONFLICT", 409, "Mahasiswa belum mengumpulkan tugas ini.");
  if (!(await deps.repository.grade(assignmentId, studentId, input, actor.id, clock(deps)))) throw new AppError("NOT_FOUND", 404, "Submission not found.");
  await deps.repository.notifyGrade(assignmentId, studentId, assignment.title).catch(() => undefined);
  await deps.audit({ actor, action: "submission.graded", targetType: "assignment", targetId: assignmentId, metadata: { studentId } });
  return { assignmentId, studentId, score: input.score };
}

// ---- Student side (resolved through the student's own task, so another student's task id is a 404)
export async function getOwnSubmission(actor: AssignmentActor, taskId: string, deps: AssignmentDependencies) {
  requirePermission(actor, "enrollment:self");
  const link = await deps.repository.findOwnTaskAssignment(actor.id, taskId);
  if (!link) throw new AppError("NOT_FOUND", 404, "Tugas ini tidak menerima pengumpulan online.");
  return deps.repository.findSubmission(link.assignmentId, actor.id);
}

export async function submitOwn(actor: AssignmentActor, taskId: string, input: SubmissionInput, deps: AssignmentDependencies) {
  requirePermission(actor, "enrollment:self");
  const link = await deps.repository.findOwnTaskAssignment(actor.id, taskId);
  if (!link) throw new AppError("NOT_FOUND", 404, "Tugas ini tidak menerima pengumpulan online.");
  const now = clock(deps);
  const late = Boolean(link.dueAt && now > link.dueAt);
  if (late && !link.allowLate) throw new AppError("CONFLICT", 409, "Tenggat pengumpulan sudah lewat.");
  if (input.attachmentIds.length > 0 && !(await deps.repository.attachmentsUsable(actor.id, link.assignmentId, input.attachmentIds))) {
    throw new AppError("INVALID_REQUEST", 400, "Lampiran tidak valid.");
  }
  const saved = await deps.repository.saveSubmission(link.assignmentId, actor.id, input.body, late, now, input.attachmentIds);
  if (!saved) throw new AppError("CONFLICT", 409, "Tugas sudah dinilai dan tidak dapat diubah.");
  await deps.audit({ actor, action: "submission.saved", targetType: "assignment", targetId: link.assignmentId });
  return saved;
}
