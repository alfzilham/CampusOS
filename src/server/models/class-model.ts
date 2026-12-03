import "server-only";
import type { ScheduleKind } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import type { ClassListQuery } from "./class-schema";

const apiKind: Record<ScheduleKind, "kuliah" | "praktikum"> = {
  KULIAH: "kuliah",
  PRAKTIKUM: "praktikum",
};

export interface ClassDto {
  id: string;
  courseId: string;
  termId: string;
  termLabel: string;
  code: string;
  title: string;
  section: string;
  sks: number;
  archived: boolean;
  source: string;
  events: { startsAt: string; endsAt: string | null; room: string | null; kind: "kuliah" | "praktikum" }[];
}

export interface ClassPage { items: ClassDto[]; total: number }

const classInclude = {
  term: { select: { externalId: true, label: true } },
  events: {
    orderBy: [{ startsAt: "asc" as const }, { id: "asc" as const }],
    select: { startsAt: true, endsAt: true, room: true, kind: true },
  },
};

function toDto(course: {
  id: string;
  externalId: string;
  code: string;
  title: string;
  section: string;
  sks: number;
  archived: boolean;
  source: string;
  term: { externalId: string; label: string };
  events: { startsAt: Date; endsAt: Date | null; room: string | null; kind: ScheduleKind }[];
}): ClassDto {
  return {
    id: course.id,
    courseId: course.externalId,
    termId: course.term.externalId,
    termLabel: course.term.label,
    code: course.code,
    title: course.title,
    section: course.section,
    sks: course.sks,
    archived: course.archived,
    source: course.source,
    events: course.events.map((event) => ({
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt?.toISOString() ?? null,
      room: event.room,
      kind: apiKind[event.kind],
    })),
  };
}

export async function listOwnedClasses(ownerId: string, query: ClassListQuery): Promise<ClassPage> {
  const prisma = getPrisma();
  const where = {
    ownerId,
    archived: query.archived,
    ...(query.termId ? { term: { externalId: query.termId } } : {}),
    ...(query.q ? { OR: [
      { code: { contains: query.q, mode: "insensitive" as const } },
      { title: { contains: query.q, mode: "insensitive" as const } },
    ] } : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.course.findMany({
      where,
      include: classInclude,
      orderBy: [{ term: { externalId: "desc" } }, { code: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.course.count({ where }),
  ]);
  return { items: rows.map(toDto), total };
}

export async function findOwnedClass(ownerId: string, id: string): Promise<ClassDto | null> {
  const course = await getPrisma().course.findFirst({ where: { id, ownerId }, include: classInclude });
  return course ? toDto(course) : null;
}
