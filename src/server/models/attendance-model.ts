import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { AttendanceSummaryDto } from "./attendance-schema";
import { attendancePercentage, type AttendanceRepository } from "../services/attendance-service";

const sessionSelect = { id: true, offeringId: true, meetingNumber: true, opensAt: true, closesAt: true, closedAt: true } as const;
const dto = (s: { id: string; offeringId: string; meetingNumber: number; opensAt: Date; closesAt: Date; closedAt: Date | null }) => ({
  id: s.id, offeringId: s.offeringId, meetingNumber: s.meetingNumber, opensAt: s.opensAt.toISOString(), closesAt: s.closesAt.toISOString(), closedAt: s.closedAt?.toISOString() ?? null,
});

const base: Omit<AttendanceRepository, "isAssignedAssistant" | "listSessions" | "sessionRoster" | "upsertMark"> = {
  async findOfferingOwner(offeringId) {
    return getPrisma().classOffering.findUnique({ where: { id: offeringId }, select: { id: true, lecturerId: true } });
  },
  async createSession(input) {
    try {
      return dto(await getPrisma().attendanceSession.create({ data: input, select: sessionSelect }));
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return null;
      throw error;
    }
  },
  async findSession(sessionId) {
    const row = await getPrisma().attendanceSession.findUnique({ where: { id: sessionId }, select: { ...sessionSelect, qrSecret: true, offering: { select: { lecturerId: true } } } });
    return row ? { ...dto(row), lecturerId: row.offering.lecturerId, qrSecret: row.qrSecret } : null;
  },
  async closeSession(sessionId, at) {
    await getPrisma().attendanceSession.updateMany({ where: { id: sessionId, closedAt: null }, data: { closedAt: at } });
  },
  async isEnrolled(studentId, offeringId) {
    return (await getPrisma().enrollment.count({ where: { studentId, offeringId, status: "ENROLLED" } })) > 0;
  },
  async recordPresent(sessionId, studentId, at) {
    const existing = await getPrisma().attendanceRecord.findUnique({ where: { sessionId_studentId: { sessionId, studentId } } });
    if (existing) return { created: false, markedAt: existing.markedAt };
    try {
      const row = await getPrisma().attendanceRecord.create({ data: { id: randomUUID(), sessionId, studentId, status: "PRESENT", method: "QR", markedAt: at } });
      return { created: true, markedAt: row.markedAt };
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        const winner = await getPrisma().attendanceRecord.findUniqueOrThrow({ where: { sessionId_studentId: { sessionId, studentId } } });
        return { created: false, markedAt: winner.markedAt };
      }
      throw error;
    }
  },
  async summarize(studentId, offeringId, now) {
    const prisma = getPrisma();
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId, status: "ENROLLED", ...(offeringId ? { offeringId } : { offering: { semester: { active: true } } }) },
      select: { offering: { select: { id: true, code: true, title: true, attendanceSessions: { where: { opensAt: { lte: now } }, orderBy: { meetingNumber: "asc" }, select: { id: true, meetingNumber: true, opensAt: true, records: { where: { studentId }, select: { status: true } } } } } } },
    });
    return enrollments.map(({ offering }): AttendanceSummaryDto => {
      const records = offering.attendanceSessions.map((s) => ({
        sessionId: s.id, meetingNumber: s.meetingNumber, date: s.opensAt.toISOString().slice(0, 10),
        status: (s.records[0]?.status ?? "ABSENT").toLowerCase() as "present" | "permitted" | "sick" | "absent",
      }));
      const count = (status: string) => records.filter((r) => r.status === status).length;
      return {
        offering: { id: offering.id, code: offering.code, title: offering.title }, sessionsHeld: records.length,
        present: count("present"), permitted: count("permitted"), sick: count("sick"), absent: count("absent"),
        percentage: attendancePercentage(records.length, count("present")), records,
      };
    });
  },
};

const rosterSelect = { id: true, name: true, studentProfile: { select: { npm: true } } } as const;

export const attendanceStaffRepository = {
  async isAssignedAssistant(offeringId: string, userId: string) {
    return (await getPrisma().labAssignment.count({ where: { offeringId, assistantId: userId } })) > 0;
  },
  async listSessions(offeringId: string) {
    const [sessions, enrolled] = await Promise.all([
      getPrisma().attendanceSession.findMany({ where: { offeringId }, orderBy: { meetingNumber: "asc" }, select: { ...sessionSelect, _count: { select: { records: { where: { status: "PRESENT" as const } } } } } }),
      getPrisma().enrollment.count({ where: { offeringId, status: "ENROLLED" } }),
    ]);
    return sessions.map(({ _count, ...s }) => ({ ...dto(s), enrolled, present: _count.records }));
  },
  async sessionRoster(sessionId: string, offeringId: string) {
    const [students, records] = await Promise.all([
      getPrisma().enrollment.findMany({ where: { offeringId, status: "ENROLLED" }, orderBy: { student: { name: "asc" } }, select: { student: { select: rosterSelect } } }),
      getPrisma().attendanceRecord.findMany({ where: { sessionId }, select: { studentId: true, status: true, method: true, markedAt: true } }),
    ]);
    const byStudent = new Map(records.map((r) => [r.studentId, r]));
    return students.map(({ student }) => {
      const r = byStudent.get(student.id);
      return {
        student: { id: student.id, name: student.name, npm: student.studentProfile?.npm ?? null },
        status: r ? (r.status.toLowerCase() as "present" | "permitted" | "sick" | "absent") : null,
        method: r ? (r.method === "QR" ? ("qr" as const) : ("manual" as const)) : null,
        markedAt: r?.markedAt.toISOString() ?? null,
      };
    });
  },
  async upsertMark(sessionId: string, studentId: string, status: "present" | "permitted" | "sick" | "absent", markedById: string, at: Date) {
    const value = status.toUpperCase() as "PRESENT" | "PERMITTED" | "SICK" | "ABSENT";
    await getPrisma().attendanceRecord.upsert({
      where: { sessionId_studentId: { sessionId, studentId } },
      create: { id: randomUUID(), sessionId, studentId, status: value, method: "MANUAL", markedAt: at, markedById },
      update: { status: value, method: "MANUAL", markedAt: at, markedById },
    });
  },
};

export const attendanceRepository: AttendanceRepository = { ...base, ...attendanceStaffRepository };
