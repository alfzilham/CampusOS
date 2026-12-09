import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { ASSIGNMENT_TASK_SOURCE } from "./task-materialize";
import type { AssignmentDto, AssignmentPatch, SubmissionDto } from "./assignment-schema";
import { toMediaDto } from "./media-model";
import type { AssignmentRepository } from "../services/assignment-service";

type AssignmentRow = { id: string; offeringId: string; title: string; instructions: string; category: string; points: number | null; dueAt: Date | null; allowLate: boolean; createdAt: Date };
const toDto = (a: AssignmentRow): AssignmentDto => ({ id: a.id, offeringId: a.offeringId, title: a.title, instructions: a.instructions, category: a.category, points: a.points, dueAt: a.dueAt?.toISOString() ?? null, allowLate: a.allowLate, createdAt: a.createdAt.toISOString() });

type AttachmentRow = { id: string; name: string; contentType: string; size: number; purpose: string; createdAt: Date };
type SubmissionRow = { body: string; submittedAt: Date; late: boolean; score: Prisma.Decimal | null; feedback: string | null; gradedAt: Date | null; attachments?: AttachmentRow[] };
const withAttachments = { attachments: { where: { deletedAt: null }, orderBy: { createdAt: "asc" as const } } };
const toSubmission = (s: SubmissionRow): SubmissionDto => ({ body: s.body, submittedAt: s.submittedAt.toISOString(), late: s.late, score: s.score === null ? null : Number(s.score), feedback: s.feedback, gradedAt: s.gradedAt?.toISOString() ?? null, attachments: (s.attachments ?? []).map(toMediaDto) });

export const assignmentRepository: AssignmentRepository = {
  async findOfferingOwner(offeringId) {
    return getPrisma().classOffering.findUnique({ where: { id: offeringId }, select: { id: true, code: true, lecturerId: true } });
  },
  async create(offeringId, createdById, input) {
    return getPrisma().$transaction(async (tx) => {
      const offering = await tx.classOffering.findUniqueOrThrow({ where: { id: offeringId }, select: { code: true } });
      const row = await tx.assignment.create({
        data: { id: randomUUID(), offeringId, createdById, title: input.title, instructions: input.instructions, category: input.category, points: input.points ?? null, dueAt: input.dueAt ? new Date(input.dueAt) : null, allowLate: input.allowLate },
      });
      const students = await tx.enrollment.findMany({ where: { offeringId, status: "ENROLLED" }, select: { studentId: true } });
      const tasks = students.map((s) => ({ id: randomUUID(), ownerId: s.studentId }));
      if (tasks.length > 0) {
        await tx.task.createMany({
          data: tasks.map((t) => ({ id: t.id, ownerId: t.ownerId, courseId: offeringId, title: row.title, instructions: row.instructions, category: row.category, points: row.points, postedAt: row.createdAt, dueAt: row.dueAt, allowLate: row.allowLate, source: ASSIGNMENT_TASK_SOURCE, assignmentId: row.id })),
        });
        await tx.notification.createMany({
          data: tasks.map((t) => ({ ownerId: t.ownerId, kind: "TASK" as const, title: `Tugas baru ${offering.code}: ${row.title}`.slice(0, 200), body: row.instructions.slice(0, 300), href: `/app/tugas/${t.id}` })),
        });
      }
      return { assignment: toDto(row), students: tasks.length };
    });
  },
  async list(offeringId) {
    const [rows, enrolled] = await Promise.all([
      getPrisma().assignment.findMany({ where: { offeringId }, orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { submissions: true } }, submissions: { where: { gradedAt: { not: null } }, select: { id: true } } } }),
      getPrisma().enrollment.count({ where: { offeringId, status: "ENROLLED" } }),
    ]);
    return rows.map((r) => ({ ...toDto(r), enrolled, submitted: r._count.submissions, graded: r.submissions.length }));
  },
  async find(assignmentId) {
    const row = await getPrisma().assignment.findUnique({ where: { id: assignmentId }, include: { offering: { select: { lecturerId: true } } } });
    return row ? { ...toDto(row), lecturerId: row.offering.lecturerId } : null;
  },
  async update(assignmentId, patch: AssignmentPatch) {
    const data = {
      ...(patch.title !== undefined ? { title: patch.title } : {}), ...(patch.instructions !== undefined ? { instructions: patch.instructions } : {}),
      ...(patch.points !== undefined ? { points: patch.points } : {}), ...(patch.allowLate !== undefined ? { allowLate: patch.allowLate } : {}),
      ...(patch.dueAt !== undefined ? { dueAt: patch.dueAt ? new Date(patch.dueAt) : null } : {}),
    };
    await getPrisma().$transaction([
      getPrisma().assignment.update({ where: { id: assignmentId }, data }),
      getPrisma().task.updateMany({ where: { assignmentId }, data }),
    ]);
  },
  async remove(assignmentId) {
    await getPrisma().assignment.deleteMany({ where: { id: assignmentId } });
  },
  async detail(assignmentId) {
    const row = await getPrisma().assignment.findUnique({ where: { id: assignmentId } });
    if (!row) return null;
    const [students, submissions] = await Promise.all([
      getPrisma().enrollment.findMany({ where: { offeringId: row.offeringId, status: "ENROLLED" }, orderBy: { student: { name: "asc" } }, select: { student: { select: { id: true, name: true, studentProfile: { select: { npm: true } } } } } }),
      getPrisma().submission.findMany({ where: { assignmentId }, include: withAttachments }),
    ]);
    const byStudent = new Map(submissions.map((s) => [s.studentId, s]));
    return {
      assignment: toDto(row),
      entries: students.map(({ student }) => ({ student: { id: student.id, name: student.name, npm: student.studentProfile?.npm ?? null }, submission: byStudent.has(student.id) ? toSubmission(byStudent.get(student.id)!) : null })),
    };
  },
  async findOwnTaskAssignment(studentId, taskId) {
    const row = await getPrisma().task.findFirst({ where: { id: taskId, ownerId: studentId, assignmentId: { not: null } }, select: { assignmentId: true, dueAt: true, allowLate: true } });
    return row?.assignmentId ? { assignmentId: row.assignmentId, dueAt: row.dueAt, allowLate: row.allowLate } : null;
  },
  async findSubmission(assignmentId, studentId) {
    const row = await getPrisma().submission.findUnique({ where: { assignmentId_studentId: { assignmentId, studentId } }, include: withAttachments });
    return row ? toSubmission(row) : null;
  },
  async saveSubmission(assignmentId, studentId, body, late, at, attachmentIds) {
    return getPrisma().$transaction(async (tx) => {
      const existing = await tx.submission.findUnique({ where: { assignmentId_studentId: { assignmentId, studentId } } });
      if (existing?.gradedAt) return null;
      const row = existing
        ? await tx.submission.update({ where: { id: existing.id }, data: { body, late, submittedAt: at } })
        : await tx.submission.create({ data: { id: randomUUID(), assignmentId, studentId, body, late, submittedAt: at } });
      // The attachment list replaces the previous one; files dropped from it stay in the student's library.
      await tx.mediaFile.updateMany({ where: { submissionId: row.id, id: { notIn: attachmentIds } }, data: { submissionId: null } });
      if (attachmentIds.length > 0) await tx.mediaFile.updateMany({ where: { id: { in: attachmentIds }, ownerId: studentId, deletedAt: null }, data: { submissionId: row.id } });
      await tx.task.updateMany({ where: { assignmentId, ownerId: studentId }, data: { status: "DONE" } });
      const attachments = await tx.mediaFile.findMany({ where: { submissionId: row.id, deletedAt: null }, orderBy: { createdAt: "asc" } });
      return toSubmission({ ...row, attachments });
    });
  },
  async attachmentsUsable(studentId, assignmentId, ids) {
    const count = await getPrisma().mediaFile.count({
      where: { id: { in: ids }, ownerId: studentId, deletedAt: null, purpose: "submission", OR: [{ submissionId: null }, { submission: { assignmentId, studentId } }] },
    });
    return count === ids.length;
  },
  async isEnrolled(studentId, offeringId) {
    return (await getPrisma().enrollment.count({ where: { studentId, offeringId, status: "ENROLLED" } })) > 0;
  },
  async grade(assignmentId, studentId, input, gradedById, at) {
    const result = await getPrisma().submission.updateMany({ where: { assignmentId, studentId }, data: { score: input.score, feedback: input.feedback ?? null, gradedById, gradedAt: at } });
    return result.count === 1;
  },
  async notifyGrade(assignmentId, studentId, title) {
    const task = await getPrisma().task.findFirst({ where: { assignmentId, ownerId: studentId }, select: { id: true } });
    await getPrisma().notification.create({ data: { ownerId: studentId, kind: "TASK", title: `Tugas dinilai: ${title}`.slice(0, 200), body: "Dosen telah menilai pengumpulan Anda. Buka tugas untuk melihat nilai dan masukan.", href: task ? `/app/tugas/${task.id}` : "/app/tugas" } });
  },
};
