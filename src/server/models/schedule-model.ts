import "server-only";
import { expandMeetings } from "./meeting-occurrences";
import { participatedOfferings } from "./participation";
import type { ScheduleCourseQuery, ScheduleEventQuery, ScheduleKindDto } from "./schedule-schema";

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

/** Identifies data that comes from the shared CampusOS academic model (classes entered by staff or imported). */
export const SHARED_SOURCE = "CampusOS";

const page = <T>(items: T[], pageNumber: number, limit: number): SchedulePage<T> => ({ items: items.slice((pageNumber - 1) * limit, pageNumber * limit), total: items.length });

export async function listOwnedTerms(ownerId: string, pageNumber: number, limit: number): Promise<SchedulePage<ScheduleTermDto>> {
  const terms = new Map<string, ScheduleTermDto & { startsOn: number }>();
  for (const o of await participatedOfferings(ownerId)) terms.set(o.semester.id, { id: o.semester.id, label: o.semester.label, active: o.semester.active, startsOn: o.semester.startsOn.getTime() });
  const sorted = [...terms.values()].sort((a, b) => Number(b.active) - Number(a.active) || b.startsOn - a.startsOn).map(({ id, label, active }) => ({ id, label, active }));
  return page(sorted, pageNumber, limit);
}

export async function listOwnedCourses(ownerId: string, query: ScheduleCourseQuery): Promise<SchedulePage<ScheduleCourseDto>> {
  const term = query.q.toLowerCase();
  const items = (await participatedOfferings(ownerId))
    .filter((o) => o.semester.id === query.termId && (!term || `${o.code} ${o.title}`.toLowerCase().includes(term)))
    .map((o) => ({
      id: o.id, termId: o.semester.id, code: o.code, title: o.title, section: o.section, sks: o.sks,
      events: expandMeetings(o.meetings, o.semester).map((e) => ({ startsAt: e.startsAt.toISOString(), endsAt: e.endsAt.toISOString() })),
    }));
  return page(items, query.page, query.limit);
}

export async function listOwnedScheduleEvents(ownerId: string, query: ScheduleEventQuery): Promise<SchedulePage<ScheduleEventDto>> {
  const items = (await participatedOfferings(ownerId))
    .filter((o) => !o.archived && (!query.courseId || o.id === query.courseId))
    .flatMap((o) => expandMeetings(o.meetings, o.semester, { from: query.from, to: query.to })
      .filter((e) => !query.kind || e.kind === query.kind)
      .map((e): ScheduleEventDto => ({
        id: `${o.id}:${e.index}:${e.date}`, courseId: o.id, title: o.title, kind: e.kind,
        startsAt: e.startsAt.toISOString(), endsAt: e.endsAt.toISOString(), room: e.room, source: SHARED_SOURCE,
        courseCode: o.code, section: o.section, sks: o.sks,
      })))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
  return page(items, query.page, query.limit);
}
