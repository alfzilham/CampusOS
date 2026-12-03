import type { StoredTask } from "../components/tasks/taskStore";
import { apiGet, apiGetAllPages } from "./api";

export interface ApiTaskRecord {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  category: string;
  points: number | null;
  postedAt: string;
  dueAt: string | null;
  status: StoredTask["status"];
  allowLate: boolean;
  source: string;
}

export function toStoredTask(task: ApiTaskRecord): StoredTask {
  return {
    ...task,
    points: task.points ?? undefined,
    postedAt: new Date(task.postedAt),
    dueAt: task.dueAt ? new Date(task.dueAt) : null,
    attachments: [],
    classComments: [],
    privateComments: [],
    work: [],
  };
}

export async function fetchOwnedTasks(signal: AbortSignal) {
  const rows = await apiGetAllPages<ApiTaskRecord>("/api/v1/tasks", new URLSearchParams(), signal);
  return rows.map(toStoredTask);
}

export async function fetchOwnedTask(id: string, signal: AbortSignal) {
  const result = await apiGet<ApiTaskRecord>(`/api/v1/tasks/${encodeURIComponent(id)}`, signal);
  return toStoredTask(result.data);
}
