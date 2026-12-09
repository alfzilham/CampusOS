import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { ConsultationStatus, FinalProjectStatus, Prisma } from "../../generated/prisma/client";
import type { AdvisorConsultationDto, ConsultationDto, ConsultationStatusDto, FinalProjectDto, ProjectStatusDto } from "./guidance-schema";
import type { GuidanceRepository } from "../services/guidance-service";

const day = (d: Date) => d.toISOString().slice(0, 10);
const asDate = (v: string) => new Date(`${v}T00:00:00.000Z`);
const lower = <T extends string>(v: string) => v.toLowerCase() as T;

const consultationSelect = { id: true, topic: true, message: true, status: true, scheduledAt: true, advisorNote: true, createdAt: true, advisor: { select: { name: true } } } satisfies Prisma.ConsultationSelect;
type ConsultationRow = Prisma.ConsultationGetPayload<{ select: typeof consultationSelect }>;
const toConsultation = (r: ConsultationRow): ConsultationDto => ({
  id: r.id, topic: r.topic, message: r.message, status: lower<ConsultationStatusDto>(r.status), scheduledAt: r.scheduledAt?.toISOString() ?? null,
  advisorNote: r.advisorNote, createdAt: r.createdAt.toISOString(), advisorName: r.advisor.name,
});

const projectSelect = {
  id: true, title: true, abstract: true, status: true, decisionNote: true, createdAt: true, supervisor: { select: { name: true } },
  logs: { orderBy: [{ entryDate: "asc" as const }, { createdAt: "asc" as const }], select: { id: true, entryDate: true, summary: true, authorRole: true } },
} satisfies Prisma.FinalProjectSelect;
type ProjectRow = Prisma.FinalProjectGetPayload<{ select: typeof projectSelect }>;
const toProject = (r: ProjectRow): FinalProjectDto => ({
  id: r.id, title: r.title, abstract: r.abstract, status: lower<ProjectStatusDto>(r.status), decisionNote: r.decisionNote, supervisorName: r.supervisor?.name ?? null,
  createdAt: r.createdAt.toISOString(), logs: r.logs.map((l) => ({ id: l.id, entryDate: day(l.entryDate), summary: l.summary, authorRole: l.authorRole as "student" | "supervisor" })),
});

export const guidanceRepository: GuidanceRepository = {
  async findStudentContext(studentId) {
    const row = await getPrisma().studentProfile.findUnique({ where: { userId: studentId }, select: { advisorId: true } });
    return { hasProfile: Boolean(row), advisorId: row?.advisorId ?? null };
  },
  async countOpenConsultations(studentId) {
    return getPrisma().consultation.count({ where: { studentId, status: { in: ["REQUESTED", "SCHEDULED"] } } });
  },
  async createConsultation(studentId, advisorId, input) {
    return toConsultation(await getPrisma().consultation.create({ data: { id: randomUUID(), studentId, advisorId, ...input }, select: consultationSelect }));
  },
  async listOwnConsultations(studentId) {
    return (await getPrisma().consultation.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, take: 100, select: consultationSelect })).map(toConsultation);
  },
  async listAdvisorConsultations(advisorId, status) {
    const rows = await getPrisma().consultation.findMany({
      where: { advisorId, ...(status ? { status: status.toUpperCase() as ConsultationStatus } : {}) },
      orderBy: { createdAt: "desc" }, take: 100, select: { ...consultationSelect, student: { select: { id: true, name: true } } },
    });
    return rows.map(({ student, ...r }): AdvisorConsultationDto => ({ ...toConsultation(r), student }));
  },
  async findConsultation(id) {
    const r = await getPrisma().consultation.findUnique({ where: { id }, select: { id: true, studentId: true, advisorId: true, status: true } });
    return r ? { ...r, status: lower<ConsultationStatusDto>(r.status) } : null;
  },
  async updateConsultation(id, from, patch) {
    const result = await getPrisma().consultation.updateMany({
      where: { id, status: from.toUpperCase() as ConsultationStatus },
      data: { status: patch.status.toUpperCase() as ConsultationStatus, ...(patch.scheduledAt !== undefined ? { scheduledAt: patch.scheduledAt } : {}), ...(patch.note ? { advisorNote: patch.note } : {}) },
    });
    return result.count === 1;
  },
  async getOwnProject(studentId) {
    const row = await getPrisma().finalProject.findUnique({ where: { studentId }, select: projectSelect });
    return row ? toProject(row) : null;
  },
  async findProjectRow(by) {
    return getPrisma().finalProject.findFirst({ where: by, select: { id: true, studentId: true, supervisorId: true, status: true } });
  },
  async saveProposal(studentId, input, supervisorId, resubmit) {
    const data = { title: input.title, abstract: input.abstract, supervisorId, status: "PROPOSED" as FinalProjectStatus, decisionNote: null };
    const row = resubmit
      ? await getPrisma().finalProject.update({ where: { studentId }, data, select: projectSelect })
      : await getPrisma().finalProject.create({ data: { id: randomUUID(), studentId, ...data }, select: projectSelect });
    return toProject(row);
  },
  async listSupervised(supervisorId) {
    const rows = await getPrisma().finalProject.findMany({ where: { supervisorId }, orderBy: { createdAt: "desc" }, take: 100, select: { ...projectSelect, student: { select: { id: true, name: true } } } });
    return rows.map(({ student, ...r }) => ({ ...toProject(r), student }));
  },
  async setProjectStatus(id, from, to, note) {
    const result = await getPrisma().finalProject.updateMany({ where: { id, status: from as FinalProjectStatus }, data: { status: to, decisionNote: note } });
    return result.count === 1;
  },
  async addProjectLog(projectId, authorId, authorRole, input) {
    await getPrisma().finalProjectLog.create({ data: { id: randomUUID(), projectId, authorId, authorRole, summary: input.summary, entryDate: asDate(input.entryDate) } });
  },
  async isLecturer(userId) {
    return (await getPrisma().user.count({ where: { id: userId, role: "lecturer" } })) > 0;
  },
  async setAdvisor(studentId, advisorId) {
    return (await getPrisma().studentProfile.updateMany({ where: { userId: studentId }, data: { advisorId } })).count === 1;
  },
  async setSupervisor(projectId, supervisorId) {
    return (await getPrisma().finalProject.updateMany({ where: { id: projectId }, data: { supervisorId } })).count === 1;
  },
};
