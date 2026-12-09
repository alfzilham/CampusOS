import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { CalendarKind, Prisma } from "../../generated/prisma/client";
import type { CalendarEventDto, ContractDto, RpsDto } from "./class-docs-schema";
import type { ClassDocsRepository } from "../services/class-docs-service";

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const asDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

function toEvent(row: { id: string; semesterId: string | null; title: string; kind: CalendarKind; startsOn: Date; endsOn: Date | null }): CalendarEventDto {
  return { id: row.id, semesterId: row.semesterId, title: row.title, kind: row.kind.toLowerCase() as CalendarEventDto["kind"], startsOn: day(row.startsOn)!, endsOn: day(row.endsOn) };
}

export const classDocsRepository: ClassDocsRepository = {
  async findAccess(offeringId, userId) {
    const row = await getPrisma().classOffering.findUnique({
      where: { id: offeringId },
      select: { lecturerId: true, enrollments: { where: { studentId: userId, status: "ENROLLED" }, select: { id: true }, take: 1 } },
    });
    return row ? { lecturerId: row.lecturerId, enrolled: row.enrollments.length > 0 } : null;
  },
  async getRps(offeringId) {
    const row = await getPrisma().rps.findUnique({ where: { offeringId } });
    return row ? { offeringId, objectives: row.objectives, weeks: row.weeks as RpsDto["weeks"], references: row.references as string[], updatedAt: row.updatedAt.toISOString() } : null;
  },
  async upsertRps(offeringId, input, updatedById) {
    const data = { objectives: input.objectives, weeks: input.weeks as Prisma.InputJsonValue, references: input.references as Prisma.InputJsonValue, updatedById };
    const row = await getPrisma().rps.upsert({ where: { offeringId }, create: { id: randomUUID(), offeringId, ...data }, update: data });
    return { offeringId, ...input, updatedAt: row.updatedAt.toISOString() };
  },
  async getContract(offeringId) {
    const row = await getPrisma().courseContract.findUnique({ where: { offeringId } });
    return row ? { offeringId, body: row.body, grading: row.grading as ContractDto["grading"], minAttendancePercent: row.minAttendancePercent, updatedAt: row.updatedAt.toISOString() } : null;
  },
  async upsertContract(offeringId, input, updatedById) {
    const data = { body: input.body, grading: input.grading as Prisma.InputJsonValue, minAttendancePercent: input.minAttendancePercent, updatedById };
    const row = await getPrisma().courseContract.upsert({ where: { offeringId }, create: { id: randomUUID(), offeringId, ...data }, update: data });
    return { offeringId, ...input, updatedAt: row.updatedAt.toISOString() };
  },
  async listCalendar(query) {
    const where: Prisma.CalendarEventWhereInput = {
      ...(query.semesterId ? { semesterId: query.semesterId } : {}),
      ...(query.from ? { OR: [{ endsOn: { gte: asDate(query.from) } }, { endsOn: null, startsOn: { gte: asDate(query.from) } }] } : {}),
      ...(query.to ? { startsOn: { lte: asDate(query.to) } } : {}),
    };
    const rows = await getPrisma().calendarEvent.findMany({ where, orderBy: [{ startsOn: "asc" }, { id: "asc" }], take: 500 });
    return rows.map(toEvent);
  },
  async createCalendarEvent(input, createdById) {
    const row = await getPrisma().calendarEvent.create({
      data: { id: randomUUID(), title: input.title, kind: input.kind.toUpperCase() as CalendarKind, startsOn: asDate(input.startsOn), endsOn: input.endsOn ? asDate(input.endsOn) : null, semesterId: input.semesterId ?? null, createdById },
    });
    return toEvent(row);
  },
  async deleteCalendarEvent(id) {
    return (await getPrisma().calendarEvent.deleteMany({ where: { id } })).count === 1;
  },
};
