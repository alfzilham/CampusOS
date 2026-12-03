import { apiGet, apiGetAllPages } from "./api";

export interface ApiClassEvent {
  startsAt: string;
  endsAt: string | null;
  room: string | null;
  kind: "kuliah" | "praktikum";
}

export interface ApiClassRecord {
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
  events: ApiClassEvent[];
}

export interface ApiClassTerm { id: string; label: string; active: boolean }

export interface ApiClassTask {
  id: string;
  courseId: string;
  title: string;
  category: string;
  dueAt: string | null;
  status: "assigned" | "not-submitted" | "done";
}

export function tasksForCourse(tasks: ApiClassTask[], courseId: string) {
  return tasks.filter((task) => task.courseId === courseId);
}

export async function fetchOwnedClasses(archived: boolean, signal: AbortSignal) {
  return apiGetAllPages<ApiClassRecord>(
    "/api/v1/classes",
    new URLSearchParams({ archived: String(archived) }),
    signal,
  );
}

export async function fetchOwnedTerms(signal: AbortSignal) {
  return apiGetAllPages<ApiClassTerm>("/api/v1/schedule/terms", new URLSearchParams(), signal);
}

export async function fetchOwnedClass(id: string, signal: AbortSignal) {
  const result = await apiGet<ApiClassRecord>(`/api/v1/classes/${encodeURIComponent(id)}`, signal);
  return result.data;
}

export async function fetchOwnedClassTasks(courseId: string, signal: AbortSignal) {
  const tasks = await apiGetAllPages<ApiClassTask>("/api/v1/tasks", new URLSearchParams(), signal);
  return tasksForCourse(tasks, courseId);
}
