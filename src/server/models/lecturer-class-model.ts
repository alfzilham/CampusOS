import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import { materializeTasksForEnrollment } from "./task-materialize";
import type { Prisma } from "../../generated/prisma/client";
import type { AnnouncementDto, LecturerOfferingDto, RosterEntryDto } from "./lecturer-class-schema";
import type { LecturerClassRepository } from "../services/lecturer-class-service";

const offeringSelect = {
  id: true, semesterId: true, code: true, title: true, section: true, sks: true, room: true, capacity: true, archived: true, joinCode: true, lecturerId: true,
  semester: { select: { label: true } }, lecturer: { select: { name: true } },
  meetings: { orderBy: [{ weekday: "asc" as const }, { startMinute: "asc" as const }], select: { weekday: true, startMinute: true, endMinute: true, room: true, kind: true } },
  _count: { select: { enrollments: { where: { status: "ENROLLED" as const } } } },
} satisfies Prisma.ClassOfferingSelect;
type Row = Prisma.ClassOfferingGetPayload<{ select: typeof offeringSelect }>;

function toDto(r: Row): LecturerOfferingDto & { lecturerId: string | null } {
  return {
    id: r.id, semesterId: r.semesterId, semesterLabel: r.semester.label, code: r.code, title: r.title, section: r.section, sks: r.sks, room: r.room, capacity: r.capacity,
    enrolledCount: r._count.enrollments, archived: r.archived, lecturerName: r.lecturer?.name ?? null, joinCode: r.joinCode, lecturerId: r.lecturerId,
    meetings: r.meetings.map((m) => ({ weekday: m.weekday, startMinute: m.startMinute, endMinute: m.endMinute, room: m.room, kind: m.kind === "PRAKTIKUM" ? "praktikum" : "kuliah" })),
  };
}

const rosterSelect = { id: true, createdAt: true, student: { select: { id: true, name: true, studentProfile: { select: { npm: true } } } } } satisfies Prisma.EnrollmentSelect;
const toRoster = (r: Prisma.EnrollmentGetPayload<{ select: typeof rosterSelect }>): RosterEntryDto => ({
  enrollmentId: r.id, enrolledAt: r.createdAt.toISOString(), student: { id: r.student.id, name: r.student.name, npm: r.student.studentProfile?.npm ?? null },
});

const announcementSelect = { id: true, title: true, body: true, createdAt: true } as const;
async function toAnnouncement(row: { id: string; title: string; body: string; createdAt: Date }, authorId: string): Promise<AnnouncementDto> {
  const author = await getPrisma().user.findUnique({ where: { id: authorId }, select: { name: true } });
  return { id: row.id, title: row.title, body: row.body, createdAt: row.createdAt.toISOString(), authorName: author?.name ?? null };
}

export const lecturerClassRepository: LecturerClassRepository = {
  async listOfferings({ lecturerId }) {
    const rows = await getPrisma().classOffering.findMany({ where: lecturerId ? { lecturerId } : {}, orderBy: [{ semester: { startsOn: "desc" } }, { code: "asc" }], take: 200, select: offeringSelect });
    return rows.map((r) => { const { lecturerId: _l, ...dto } = toDto(r); void _l; return dto; });
  },
  async getOffering(id) {
    const row = await getPrisma().classOffering.findUnique({ where: { id }, select: offeringSelect });
    return row ? toDto(row) : null;
  },
  async updateOffering(id, patch) {
    await getPrisma().classOffering.update({ where: { id }, data: { ...(patch.room !== undefined ? { room: patch.room } : {}), ...(patch.capacity !== undefined ? { capacity: patch.capacity } : {}) } });
  },
  async setJoinCode(id, code) {
    try {
      await getPrisma().classOffering.update({ where: { id }, data: { joinCode: code } });
      return true;
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return false;
      throw error;
    }
  },
  async listRoster(offeringId) {
    return (await getPrisma().enrollment.findMany({ where: { offeringId, status: "ENROLLED" }, orderBy: { student: { name: "asc" } }, select: rosterSelect })).map(toRoster);
  },
  async findStudentByNpm(npm) {
    return (await getPrisma().studentProfile.findUnique({ where: { npm }, select: { userId: true } }))?.userId ?? null;
  },
  async addToRoster(offeringId, studentId) {
    return getPrisma().$transaction(async (tx) => {
      const offering = await tx.classOffering.findUniqueOrThrow({ where: { id: offeringId }, select: { capacity: true } });
      const existing = await tx.enrollment.findUnique({ where: { offeringId_studentId: { offeringId, studentId } } });
      if (existing?.status === "ENROLLED") return { ok: false as const, reason: "duplicate" as const };
      if (offering.capacity !== null && (await tx.enrollment.count({ where: { offeringId, status: "ENROLLED" } })) >= offering.capacity) return { ok: false as const, reason: "full" as const };
      const row = existing
        ? await tx.enrollment.update({ where: { id: existing.id }, data: { status: "ENROLLED", droppedAt: null }, select: rosterSelect })
        : await tx.enrollment.create({ data: { id: randomUUID(), offeringId, studentId }, select: rosterSelect });
      await materializeTasksForEnrollment(tx, offeringId, studentId);
      return { ok: true as const, entry: toRoster(row) };
    }, { isolationLevel: "Serializable" });
  },
  async removeFromRoster(offeringId, enrollmentId) {
    return (await getPrisma().enrollment.updateMany({ where: { id: enrollmentId, offeringId, status: "ENROLLED" }, data: { status: "DROPPED", droppedAt: new Date() } })).count === 1;
  },
  async createAnnouncement(offeringId, authorId, input) {
    const row = await getPrisma().announcement.create({ data: { id: randomUUID(), offeringId, authorId, ...input }, select: announcementSelect });
    return toAnnouncement(row, authorId);
  },
  async listAnnouncements(offeringId) {
    const rows = await getPrisma().announcement.findMany({ where: { offeringId }, orderBy: { createdAt: "desc" }, take: 100, select: { ...announcementSelect, authorId: true } });
    const authors = await getPrisma().user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.authorId))] } }, select: { id: true, name: true } });
    const names = new Map(authors.map((a) => [a.id, a.name]));
    return rows.map((r) => ({ id: r.id, title: r.title, body: r.body, createdAt: r.createdAt.toISOString(), authorName: names.get(r.authorId) ?? null }));
  },
  async findAnnouncement(id) {
    return getPrisma().announcement.findUnique({ where: { id }, select: { id: true, offeringId: true, authorId: true } });
  },
  async deleteAnnouncement(id) {
    await getPrisma().announcement.deleteMany({ where: { id } });
  },
  async notifyEnrolled(offeringId, title, body) {
    const students = await getPrisma().enrollment.findMany({ where: { offeringId, status: "ENROLLED" }, select: { studentId: true } });
    if (students.length === 0) return 0;
    const result = await getPrisma().notification.createMany({ data: students.map((s) => ({ ownerId: s.studentId, kind: "CLASS" as const, title: title.slice(0, 200), body, href: "/app/kelas" })) });
    return result.count;
  },
  async findAccess(offeringId, userId) {
    const row = await getPrisma().classOffering.findUnique({ where: { id: offeringId }, select: { lecturerId: true, enrollments: { where: { studentId: userId, status: "ENROLLED" }, select: { id: true }, take: 1 } } });
    return row ? { lecturerId: row.lecturerId, enrolled: row.enrollments.length > 0 } : null;
  },
};
