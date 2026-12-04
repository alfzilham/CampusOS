import { apiGetAllPages } from "./api";
import { fetchOwnedClasses, type ApiClassRecord } from "./classes-data";
import { fetchOwnedTasks, type ApiTaskRecord } from "./tasks-data";
import { shortDate, time } from "./format";
import type { Course, ScheduleEvent, Task } from "./fixtures";

interface ApiScheduleSearchEvent {
  id: string;
  courseId: string;
  title: string;
  startsAt: string;
  courseCode: string;
  section: string;
}

export interface OwnedGlobalSearchData {
  classes: ApiClassRecord[];
  tasks: Pick<ApiTaskRecord, "id" | "courseId" | "title">[];
  events: ApiScheduleSearchEvent[];
}

export interface GlobalSearchItem {
  to: string;
  title: string;
  meta: string;
}

export interface OwnedGlobalSearchResults {
  classes: GlobalSearchItem[];
  tasks: GlobalSearchItem[];
  events: GlobalSearchItem[];
}

export interface DemoGlobalSearchData {
  classes: Pick<Course, "id" | "code" | "title" | "archived">[];
  tasks: Pick<Task, "id" | "courseId" | "title">[];
  events: Pick<ScheduleEvent, "kind" | "title" | "startsAt">[];
}

export function searchDemoGlobalSearchData(data: DemoGlobalSearchData, query: string): OwnedGlobalSearchResults {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return { classes: [], tasks: [], events: [] };

  const matches = (...values: Array<string | undefined>) => values.some((value) => value?.toLowerCase().includes(normalized));
  const courseById = new Map(data.classes.map((course) => [course.id, course]));

  return {
    classes: data.classes
      .filter((course) => matches(course.title, course.code))
      .map((course) => ({
        to: `/app/kelas/${encodeURIComponent(course.id)}`,
        title: course.title,
        meta: `${course.code}${course.archived ? " · Diarsipkan" : ""}`,
      })),
    tasks: data.tasks
      .filter((task) => matches(task.title))
      .map((task) => ({
        to: `/app/tugas/${encodeURIComponent(task.id)}`,
        title: task.title,
        meta: courseById.get(task.courseId)?.title ?? "",
      })),
    events: data.events
      .filter((event) => event.kind !== "tugas" && matches(event.title))
      .map((event) => ({
        to: "/app/kalender",
        title: event.title,
        meta: `${shortDate(event.startsAt)}, ${time(event.startsAt)}`,
      })),
  };
}

export async function fetchOwnedGlobalSearchData(signal: AbortSignal): Promise<OwnedGlobalSearchData> {
  const [activeClasses, archivedClasses, tasks] = await Promise.all([
    fetchOwnedClasses(false, signal),
    fetchOwnedClasses(true, signal),
    fetchOwnedTasks(signal),
  ]);
  const classes = [...activeClasses, ...archivedClasses];
  let minStart = Number.POSITIVE_INFINITY;
  let maxStart = Number.NEGATIVE_INFINITY;

  for (const course of classes) {
    for (const event of course.events) {
      const startsAt = Date.parse(event.startsAt);
      if (!Number.isFinite(startsAt)) continue;
      minStart = Math.min(minStart, startsAt);
      maxStart = Math.max(maxStart, startsAt);
    }
  }

  const events = Number.isFinite(minStart)
    ? await apiGetAllPages<ApiScheduleSearchEvent>(
        "/api/v1/schedule/events",
        new URLSearchParams({ from: new Date(minStart).toISOString(), to: new Date(maxStart + 1).toISOString() }),
        signal,
      )
    : [];

  return { classes, tasks: tasks.map(({ id, courseId, title }) => ({ id, courseId, title })), events };
}

export function searchOwnedGlobalSearchData(data: OwnedGlobalSearchData, query: string): OwnedGlobalSearchResults {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return { classes: [], tasks: [], events: [] };

  const matches = (...values: Array<string | undefined>) => values.some((value) => value?.toLowerCase().includes(normalized));
  const courseById = new Map(data.classes.map((course) => [course.courseId, course]));
  const coursesByCode = new Map(data.classes.map((course) => [course.code.toLowerCase(), course]));

  return {
    classes: data.classes
      .filter((course) => matches(course.title, course.code))
      .map((course) => ({
        to: `/app/kelas/${encodeURIComponent(course.id)}`,
        title: course.title,
        meta: `${course.code}${course.archived ? " · Diarsipkan" : ""}`,
      })),
    tasks: data.tasks
      .filter((task) => matches(task.title))
      .map((task) => ({
        to: `/app/tugas/${encodeURIComponent(task.id)}`,
        title: task.title,
        meta: courseById.get(task.courseId)?.title ?? "",
      })),
    events: data.events
      .filter((event) => matches(event.title, event.courseCode, event.section))
      .map((event) => {
        const startsAt = new Date(event.startsAt);
        const course = coursesByCode.get(event.courseCode.toLowerCase());
        return {
          to: "/app/kalender",
          title: event.title,
          meta: `${course?.title ? `${course.title} · ` : ""}${shortDate(startsAt)}, ${time(startsAt)}`,
        };
      }),
  };
}
