import { apiGetAllPages } from "./api";
import type { EventKind, ScheduleEvent } from "./fixtures";

export interface CalendarCourse {
  id: string;
  code: string;
  title: string;
}

export type CalendarEvent = ScheduleEvent & {
  courseCode?: string;
  section?: string;
};

interface ApiScheduleEvent {
  id: string;
  courseId: string;
  title: string;
  kind: Exclude<EventKind, "tugas">;
  startsAt: string;
  endsAt: string | null;
  room: string | null;
  source: string;
  courseCode: string;
  section: string;
}

interface ApiTask {
  id: string;
  courseId: string;
  title: string;
  dueAt: string | null;
  source: string;
}

interface ApiTerm {
  id: string;
  label: string;
  active: boolean;
}

interface ApiCourse {
  id: string;
  code: string;
  title: string;
}

export function mapCalendarEvents(scheduleEvents: ApiScheduleEvent[], tasks: ApiTask[]): CalendarEvent[] {
  return [
    ...scheduleEvents.map((event) => ({
      id: `schedule:${event.id}`,
      courseId: event.courseId,
      title: event.title,
      kind: event.kind,
      startsAt: new Date(event.startsAt),
      ...(event.endsAt ? { endsAt: new Date(event.endsAt) } : {}),
      ...(event.room ? { room: event.room } : {}),
      source: event.source,
      courseCode: event.courseCode,
      section: event.section,
    })),
    ...tasks.flatMap((task) => task.dueAt ? [{
      id: `task:${task.id}`,
      courseId: task.courseId,
      title: task.title,
      kind: "tugas" as const,
      startsAt: new Date(task.dueAt),
      source: task.source,
      taskId: task.id,
    }] : []),
  ];
}

export async function fetchCalendarData(from: Date, to: Date, signal: AbortSignal) {
  const fromIso = from.toISOString();
  const toIso = to.toISOString();
  const [scheduleEvents, tasks, terms] = await Promise.all([
    apiGetAllPages<ApiScheduleEvent>(
      "/api/v1/schedule/events",
      new URLSearchParams({ from: fromIso, to: toIso }),
      signal,
    ),
    apiGetAllPages<ApiTask>(
      "/api/v1/tasks",
      new URLSearchParams({ dueFrom: fromIso, dueTo: toIso }),
      signal,
    ),
    apiGetAllPages<ApiTerm>("/api/v1/schedule/terms", new URLSearchParams(), signal),
  ]);

  const activeTerm = terms.find((term) => term.active);
  const courses = activeTerm
    ? await apiGetAllPages<ApiCourse>(
        "/api/v1/schedule/courses",
        new URLSearchParams({ termId: activeTerm.id }),
        signal,
      )
    : [];

  return {
    events: mapCalendarEvents(scheduleEvents, tasks),
    courses: courses.map(({ id, code, title }) => ({ id, code, title })),
  };
}
