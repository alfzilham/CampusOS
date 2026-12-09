import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { materializeTasksForEnrollment } from "./task-materialize";
import { newJoinCode } from "../services/lecturer-class-service";
import { ImportRowError, offeringKey, type ImportPlan, type ImportRepository } from "../services/import-service";

type Tx = Prisma.TransactionClient;
class Rollback extends Error { constructor(readonly counts: { created: number; updated: number }) { super("rollback"); } }

const asDate = (v: string) => new Date(`${v}T00:00:00.000Z`);

async function apply(tx: Tx, plan: ImportPlan): Promise<{ created: number; updated: number }> {
  let created = 0;
  let updated = 0;

  if (plan.type === "semesters") {
    for (const i of plan.items) {
      const data = { label: i.label, startsOn: asDate(i.startsOn), endsOn: asDate(i.endsOn), krsOpensAt: new Date(i.krsOpensAt), krsClosesAt: new Date(i.krsClosesAt), active: i.active };
      if (i.active) await tx.semester.updateMany({ where: { active: true, NOT: { code: i.code } }, data: { active: false } });
      const existing = await tx.semester.findUnique({ where: { code: i.code }, select: { id: true } });
      if (existing) { await tx.semester.update({ where: { id: existing.id }, data }); updated++; } else { await tx.semester.create({ data: { id: randomUUID(), code: i.code, ...data } }); created++; }
    }
  } else if (plan.type === "offerings") {
    for (const i of plan.items) {
      const existing = await tx.classOffering.findUnique({ where: { semesterId_code_section: { semesterId: i.semesterId, code: i.code, section: i.section } }, select: { id: true } });
      const data = { title: i.title, sks: i.sks, lecturerId: i.lecturerId, room: i.room, capacity: i.capacity };
      let id: string;
      if (existing) { id = existing.id; await tx.classOffering.update({ where: { id }, data }); updated++; }
      else { id = randomUUID(); await tx.classOffering.create({ data: { id, semesterId: i.semesterId, code: i.code, section: i.section, joinCode: newJoinCode(), ...data } }); created++; }
      if (i.meetings) {
        await tx.classMeeting.deleteMany({ where: { offeringId: id } });
        if (i.meetings.length) await tx.classMeeting.createMany({ data: i.meetings.map((m) => ({ id: randomUUID(), offeringId: id, ...m })) });
      }
    }
  } else if (plan.type === "enrollments") {
    const existing = await tx.enrollment.findMany({ where: { OR: plan.items.map((i) => ({ offeringId: i.offeringId, studentId: i.studentId })) }, select: { id: true, offeringId: true, studentId: true, status: true } });
    const byKey = new Map(existing.map((e) => [`${e.offeringId}|${e.studentId}`, e]));
    const capacities = new Map((await tx.classOffering.findMany({ where: { id: { in: [...new Set(plan.items.map((i) => i.offeringId))] } }, select: { id: true, capacity: true, _count: { select: { enrollments: { where: { status: "ENROLLED" } } } } } })).map((o) => [o.id, { capacity: o.capacity, count: o._count.enrollments }]));
    for (const i of plan.items) {
      const found = byKey.get(`${i.offeringId}|${i.studentId}`);
      if (found?.status === "ENROLLED") continue;
      const cap = capacities.get(i.offeringId)!;
      if (cap.capacity !== null && cap.count >= cap.capacity) throw new ImportRowError(i.row, "kelas sudah penuh");
      cap.count++;
      if (found) await tx.enrollment.update({ where: { id: found.id }, data: { status: "ENROLLED", droppedAt: null } });
      else await tx.enrollment.create({ data: { id: randomUUID(), offeringId: i.offeringId, studentId: i.studentId } });
      await materializeTasksForEnrollment(tx, i.offeringId, i.studentId);
      created++;
    }
  } else if (plan.type === "finance") {
    for (const i of plan.items) {
      const data = { description: i.description, amountIdr: i.amountIdr, status: i.status, dueOn: i.dueOn ? asDate(i.dueOn) : null, paidOn: i.paidOn ? asDate(i.paidOn) : null };
      const existing = i.reference ? await tx.financeRecord.findFirst({ where: { studentId: i.studentId, reference: i.reference }, select: { id: true } }) : null;
      if (existing) { await tx.financeRecord.update({ where: { id: existing.id }, data }); updated++; } else { await tx.financeRecord.create({ data: { id: randomUUID(), studentId: i.studentId, reference: i.reference, ...data } }); created++; }
    }
  } else {
    const enrollments = await tx.enrollment.findMany({ where: { status: "ENROLLED", OR: plan.items.map((i) => ({ offeringId: i.enrollmentKey.offeringId, studentId: i.enrollmentKey.studentId })) }, select: { id: true, offeringId: true, studentId: true } });
    const idOf = new Map(enrollments.map((e) => [`${e.offeringId}|${e.studentId}`, e.id]));
    for (const i of plan.items) {
      const enrollmentId = idOf.get(`${i.enrollmentKey.offeringId}|${i.enrollmentKey.studentId}`);
      if (!enrollmentId) throw new ImportRowError(i.row, "pendaftaran tidak ditemukan");
      const data = { score: i.score, letter: i.letter, points: i.points, published: i.published, gradedAt: new Date() };
      const existing = await tx.grade.findUnique({ where: { enrollmentId }, select: { id: true } });
      if (existing) { await tx.grade.update({ where: { id: existing.id }, data }); updated++; } else { await tx.grade.create({ data: { id: randomUUID(), enrollmentId, ...data } }); created++; }
    }
  }
  return { created, updated };
}

export const importRepository: ImportRepository = {
  async findSemesters(codes) {
    const rows = codes.length ? await getPrisma().semester.findMany({ where: { code: { in: codes } }, select: { id: true, code: true } }) : [];
    return new Map(rows.map((r) => [r.code, r.id]));
  },
  async findLecturers(emails) {
    const rows = emails.length ? await getPrisma().user.findMany({ where: { email: { in: emails }, role: "lecturer", disabledAt: null }, select: { id: true, email: true } }) : [];
    return new Map(rows.map((r) => [r.email.toLowerCase(), r.id]));
  },
  async findStudents(npms) {
    const rows = npms.length ? await getPrisma().studentProfile.findMany({ where: { npm: { in: npms } }, select: { userId: true, npm: true } }) : [];
    return new Map(rows.map((r) => [r.npm, r.userId]));
  },
  async findOfferings(keys) {
    if (keys.length === 0) return new Map();
    const rows = await getPrisma().classOffering.findMany({ where: { OR: keys.map((k) => ({ semesterId: k.semesterId, code: k.code, section: k.section })) }, select: { id: true, semesterId: true, code: true, section: true } });
    return new Map(rows.map((r) => [offeringKey(r.semesterId, r.code, r.section), r.id]));
  },
  async findEnrollments(pairs) {
    if (pairs.length === 0) return new Set();
    const rows = await getPrisma().enrollment.findMany({ where: { status: "ENROLLED", OR: pairs.map((p) => ({ offeringId: p.offeringId, studentId: p.studentId })) }, select: { offeringId: true, studentId: true } });
    return new Set(rows.map((r) => `${r.offeringId}|${r.studentId}`));
  },
  async commit(plan, dryRun) {
    try {
      return await getPrisma().$transaction(async (tx) => {
        const counts = await apply(tx, plan);
        if (dryRun) throw new Rollback(counts);
        return counts;
      }, { timeout: 55_000, maxWait: 10_000 });
    } catch (error) {
      if (error instanceof Rollback) return error.counts;
      throw error;
    }
  },
};
