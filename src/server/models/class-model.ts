import "server-only";
import type { ClassListQuery } from "./class-schema";
import { expandMeetings } from "./meeting-occurrences";
import { participatedOfferings, type ParticipatedOffering } from "./participation";
import { SHARED_SOURCE } from "./schedule-model";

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

function toDto(o: ParticipatedOffering): ClassDto {
  return {
    id: o.id, courseId: o.id, termId: o.semester.id, termLabel: o.semester.label,
    code: o.code, title: o.title, section: o.section, sks: o.sks, archived: o.archived, source: SHARED_SOURCE,
    events: expandMeetings(o.meetings, o.semester).map((e) => ({ startsAt: e.startsAt.toISOString(), endsAt: e.endsAt.toISOString(), room: e.room, kind: e.kind })),
  };
}

export async function listOwnedClasses(ownerId: string, query: ClassListQuery): Promise<ClassPage> {
  const term = query.q.toLowerCase();
  const rows = (await participatedOfferings(ownerId))
    .filter((o) => o.archived === query.archived && (!query.termId || o.semester.id === query.termId) && (!term || `${o.code} ${o.title}`.toLowerCase().includes(term)))
    .sort((a, b) => b.semester.startsOn.getTime() - a.semester.startsOn.getTime() || a.code.localeCompare(b.code) || a.id.localeCompare(b.id));
  return { items: rows.slice((query.page - 1) * query.limit, query.page * query.limit).map(toDto), total: rows.length };
}

export async function findOwnedClass(ownerId: string, id: string): Promise<ClassDto | null> {
  const found = (await participatedOfferings(ownerId)).find((o) => o.id === id);
  return found ? toDto(found) : null;
}
