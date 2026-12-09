import "server-only";
import { getPrisma } from "../db/prisma";
import type { FinanceStatus } from "../../generated/prisma/client";
import type { RecordsRepository } from "../services/records-service";

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

export const recordsRepository: RecordsRepository = {
  async listPublishedGrades(studentId, semesterId) {
    const rows = await getPrisma().grade.findMany({
      where: { published: true, enrollment: { studentId, status: "ENROLLED", ...(semesterId ? { offering: { semesterId } } : {}) } },
      select: {
        enrollmentId: true, score: true, letter: true, points: true,
        enrollment: { select: { offering: { select: { code: true, title: true, sks: true, semester: { select: { id: true, code: true, label: true } } } } } },
      },
    });
    return rows.map((r) => ({
      enrollmentId: r.enrollmentId, semesterId: r.enrollment.offering.semester.id, semesterCode: r.enrollment.offering.semester.code, semesterLabel: r.enrollment.offering.semester.label,
      code: r.enrollment.offering.code, title: r.enrollment.offering.title, sks: r.enrollment.offering.sks,
      score: r.score === null ? null : Number(r.score), letter: r.letter, points: r.points === null ? null : Number(r.points),
    }));
  },
  async findCard(studentId) {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { id: studentId }, select: { name: true, studentProfile: { select: { npm: true, studyProgram: true, cohort: true } } } });
    if (!user) return null;
    const semester = await prisma.semester.findFirst({ where: { active: true }, select: { id: true, label: true, endsOn: true } });
    const enrolledNow = semester ? (await prisma.enrollment.count({ where: { studentId, status: "ENROLLED", offering: { semesterId: semester.id } } })) > 0 : false;
    return { name: user.name, profile: user.studentProfile, activeSemester: semester ? { label: semester.label, endsOn: day(semester.endsOn)! } : null, enrolledNow };
  },
  async listFinance(studentId, query) {
    const where = { studentId, ...(query.status ? { status: query.status.toUpperCase() as FinanceStatus } : {}) };
    const [rows, total] = await Promise.all([
      getPrisma().financeRecord.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit }),
      getPrisma().financeRecord.count({ where }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        id: r.id, description: r.description, amountIdr: r.amountIdr, status: r.status.toLowerCase() as "billed" | "paid" | "overdue" | "waived",
        dueOn: day(r.dueOn), paidOn: day(r.paidOn), reference: r.reference, createdAt: r.createdAt.toISOString(),
      })),
    };
  },
  async sumOutstanding(studentId) {
    const result = await getPrisma().financeRecord.aggregate({ where: { studentId, status: { in: ["BILLED", "OVERDUE"] } }, _sum: { amountIdr: true } });
    return result._sum.amountIdr ?? 0;
  },
};
