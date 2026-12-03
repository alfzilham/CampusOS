import "server-only";
import type { ScheduleKind } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import type { ScheduleCourseQuery, ScheduleEventQuery, ScheduleKindDto } from "./schedule-schema";

const apiKind: Record<ScheduleKind, ScheduleKindDto> = { KULIAH: "kuliah", PRAKTIKUM: "praktikum" };

export interface ScheduleTermDto { id: string; label: string; active: boolean }
export interface ScheduleCourseDto {
  id: string;
  termId: string;
  code: string;
  title: string;
  section: string;
  sks: number;
  events: { startsAt: string; endsAt: string | null }[];
}
export interface ScheduleEventDto {
  id: string;
  courseId: string;
  title: string;
  kind: ScheduleKindDto;
  startsAt: string;
  endsAt: string | null;
  room: string | null;
  source: string;
  courseCode: string;
  section: string;
  sks: number;
}
export interface SchedulePage<T> { items: T[]; total: number }

export async function listOwnedTerms(ownerId: string, page: number, limit: number): Promise<SchedulePage<ScheduleTermDto>> {
  const prisma = getPrisma();
  const where = { ownerId };
  const [rows, total] = await prisma.$transaction([
    prisma.academicTerm.findMany({ where, orderBy: [{ active: "desc" }, { externalId: "desc" }], skip: (page - 1) * limit, take: limit }),
    prisma.academicTerm.count({ where }),
  ]);
  return { items: rows.map((term) => ({ id: term.externalId, label: term.label, active: term.active })), total };
}

export async function listOwnedCourses(ownerId: string, query: ScheduleCourseQuery): Promise<SchedulePage<ScheduleCourseDto>> {
  const prisma = getPrisma();
  const where = {
    ownerId,
    term: { externalId: query.termId },
    ...(query.q ? { OR: [
      { code: { contains: query.q, mode: "insensitive" as const } },
      { title: { contains: query.q, mode: "insensitive" as const } },
    ] } : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.course.findMany({
      where,
      include: { term: { select: { externalId: true } }, events: { orderBy: { startsAt: "asc" }, select: { startsAt: true, endsAt: true } } },
      orderBy: [{ code: "asc" }, { externalId: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.course.count({ where }),
  ]);
  return {
    items: rows.map((course) => ({
      id: course.externalId,
      termId: course.term.externalId,
      code: course.code,
      title: course.title,
      section: course.section,
      sks: course.sks,
      events: course.events.map((event) => ({ startsAt: event.startsAt.toISOString(), endsAt: event.endsAt?.toISOString() ?? null })),
    })),
    total,
  };
}

export async function listOwnedScheduleEvents(ownerId: string, query: ScheduleEventQuery): Promise<SchedulePage<ScheduleEventDto>> {
  const prisma = getPrisma();
  const where = {
    ownerId,
    startsAt: { gte: query.from, lt: query.to },
    ...(query.courseId ? { course: { externalId: query.courseId } } : {}),
    ...(query.kind ? { kind: query.kind === "kuliah" ? "KULIAH" as const : "PRAKTIKUM" as const } : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.scheduleEvent.findMany({
      where,
      include: { course: { select: { externalId: true, code: true, section: true, sks: true } } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.scheduleEvent.count({ where }),
  ]);
  return {
    items: rows.map((event) => ({
      id: event.id,
      courseId: event.course.externalId,
      title: event.title,
      kind: apiKind[event.kind],
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt?.toISOString() ?? null,
      room: event.room,
      source: event.source,
      courseCode: event.course.code,
      section: event.course.section,
      sks: event.course.sks,
    })),
    total,
  };
}
