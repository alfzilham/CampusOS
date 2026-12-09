import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import { materializeTasksForEnrollment } from "./task-materialize";
import type { Prisma, ScheduleKind } from "../../generated/prisma/client";
import type { EnrollmentDto, MeetingDto, OfferingDto, SemesterDto } from "./academic-core-schema";
import type { EnrollmentRepository, EnrollTarget } from "../services/enrollment-service";

const offeringSelect = {
  id: true, semesterId: true, code: true, title: true, section: true, sks: true, room: true, capacity: true, archived: true,
  lecturer: { select: { name: true } },
  meetings: { orderBy: [{ weekday: "asc" as const }, { startMinute: "asc" as const }], select: { weekday: true, startMinute: true, endMinute: true, room: true, kind: true } },
  _count: { select: { enrollments: { where: { status: "ENROLLED" as const } } } },
} satisfies Prisma.ClassOfferingSelect;

type OfferingRow = Prisma.ClassOfferingGetPayload<{ select: typeof offeringSelect }>;

const kind = (value: ScheduleKind): MeetingDto["kind"] => (value === "PRAKTIKUM" ? "praktikum" : "kuliah");

export function toOfferingDto(row: OfferingRow): OfferingDto {
  return {
    id: row.id, semesterId: row.semesterId, code: row.code, title: row.title, section: row.section, sks: row.sks,
    lecturerName: row.lecturer?.name ?? null, room: row.room, capacity: row.capacity, enrolledCount: row._count.enrollments, archived: row.archived,
    meetings: row.meetings.map((m) => ({ weekday: m.weekday, startMinute: m.startMinute, endMinute: m.endMinute, room: m.room, kind: kind(m.kind) })),
  };
}

const iso = (d: Date) => d.toISOString();
const day = (d: Date) => d.toISOString().slice(0, 10);

function toEnrollmentDto(row: { id: string; status: "ENROLLED" | "DROPPED"; createdAt: Date; offering: OfferingRow }): EnrollmentDto {
  return { id: row.id, status: row.status === "ENROLLED" ? "enrolled" : "dropped", enrolledAt: iso(row.createdAt), offering: toOfferingDto(row.offering) };
}

export const enrollmentRepository: EnrollmentRepository = {
  async listSemesters() {
    const rows = await getPrisma().semester.findMany({ orderBy: [{ active: "desc" }, { startsOn: "desc" }], take: 50 });
    return rows.map((s): SemesterDto => ({ id: s.id, code: s.code, label: s.label, startsOn: day(s.startsOn), endsOn: day(s.endsOn), krsOpensAt: iso(s.krsOpensAt), krsClosesAt: iso(s.krsClosesAt), active: s.active }));
  },
  async listOfferings(query) {
    const where: Prisma.ClassOfferingWhereInput = {
      archived: false,
      ...(query.semesterId ? { semesterId: query.semesterId } : {}),
      ...(query.q ? { OR: [{ code: { contains: query.q, mode: "insensitive" } }, { title: { contains: query.q, mode: "insensitive" } }] } : {}),
    };
    const [rows, total] = await Promise.all([
      getPrisma().classOffering.findMany({ where, orderBy: [{ code: "asc" }, { section: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit, select: offeringSelect }),
      getPrisma().classOffering.count({ where }),
    ]);
    return { items: rows.map(toOfferingDto), total };
  },
  async findOffering(id) {
    const row = await getPrisma().classOffering.findUnique({ where: { id }, select: offeringSelect });
    return row ? toOfferingDto(row) : null;
  },
  async findActiveSemesterId() {
    return (await getPrisma().semester.findFirst({ where: { active: true }, select: { id: true } }))?.id ?? null;
  },
  async listOwnEnrollments(studentId, semesterId) {
    const rows = await getPrisma().enrollment.findMany({
      where: { studentId, ...(semesterId ? { offering: { semesterId } } : {}) },
      orderBy: { createdAt: "asc" },
      select: { id: true, status: true, createdAt: true, offering: { select: offeringSelect } },
    });
    return rows.map(toEnrollmentDto);
  },
  async findEnrollTarget(by) {
    const row = await getPrisma().classOffering.findFirst({
      where: "offeringId" in by ? { id: by.offeringId } : { joinCode: by.joinCode.toUpperCase() },
      select: { id: true, semesterId: true, code: true, sks: true, capacity: true, archived: true, semester: { select: { krsOpensAt: true, krsClosesAt: true } } },
    });
    if (!row) return null;
    const { semester, ...rest } = row;
    return { ...rest, krsOpensAt: semester.krsOpensAt, krsClosesAt: semester.krsClosesAt } satisfies EnrollTarget;
  },
  async findOwnEnrollment(studentId, enrollmentId) {
    const row = await getPrisma().enrollment.findFirst({
      where: { id: enrollmentId, studentId },
      select: { id: true, status: true, offering: { select: { semester: { select: { krsOpensAt: true, krsClosesAt: true } } } } },
    });
    return row ? { id: row.id, status: row.status === "ENROLLED" ? "enrolled" : "dropped", krsOpensAt: row.offering.semester.krsOpensAt, krsClosesAt: row.offering.semester.krsClosesAt } : null;
  },
  async studentLoad(studentId, semesterId, code, offeringId) {
    const rows = await getPrisma().enrollment.findMany({
      where: { studentId, status: "ENROLLED", offering: { semesterId } },
      select: { offering: { select: { id: true, code: true, sks: true } } },
    });
    return {
      sks: rows.reduce((sum, r) => sum + r.offering.sks, 0),
      sameCourse: rows.some((r) => r.offering.code === code && r.offering.id !== offeringId),
      alreadyEnrolledHere: rows.some((r) => r.offering.id === offeringId),
    };
  },
  async createEnrollment(studentId, target) {
    return getPrisma().$transaction(async (tx) => {
      const existing = await tx.enrollment.findUnique({ where: { offeringId_studentId: { offeringId: target.id, studentId } } });
      if (existing?.status === "ENROLLED") return { ok: false as const, reason: "duplicate" as const };
      if (target.capacity !== null) {
        const count = await tx.enrollment.count({ where: { offeringId: target.id, status: "ENROLLED" } });
        if (count >= target.capacity) return { ok: false as const, reason: "full" as const };
      }
      const row = existing
        ? await tx.enrollment.update({ where: { id: existing.id }, data: { status: "ENROLLED", droppedAt: null }, select: { id: true, status: true, createdAt: true, offering: { select: offeringSelect } } })
        : await tx.enrollment.create({ data: { id: randomUUID(), offeringId: target.id, studentId }, select: { id: true, status: true, createdAt: true, offering: { select: offeringSelect } } });
      await materializeTasksForEnrollment(tx, target.id, studentId);
      return { ok: true as const, enrollment: toEnrollmentDto(row) };
    }, { isolationLevel: "Serializable" });
  },
  async markDropped(studentId, enrollmentId, at) {
    const result = await getPrisma().enrollment.updateMany({ where: { id: enrollmentId, studentId, status: "ENROLLED" }, data: { status: "DROPPED", droppedAt: at } });
    return result.count === 1;
  },
};
