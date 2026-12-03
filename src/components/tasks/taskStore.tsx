// Session task store: one module-level copy of fixtures.tasks so status, attachments and comments changed on a
// detail page show up in every list during the session. No provider needed (useSyncExternalStore).
import { useSyncExternalStore } from "react";
import { tasks as seed, type Attachment, type Task } from "../../lib/fixtures";

/** A fixture task plus the student's own demo attachments ("Tugas Anda"). */
export type StoredTask = Omit<Task, "source"> & { source: string; work: Attachment[] };

const KEY = "cos.tasks.v1";
const DATE_KEYS = new Set(["postedAt", "dueAt", "at"]);
const fresh = (): StoredTask[] => seed.map((t) => ({ ...t, work: [] }));

function load(): StoredTask[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return JSON.parse(raw, (k, v) => (DATE_KEYS.has(k) && typeof v === "string" ? new Date(v) : v)) as StoredTask[];
  } catch { /* storage blocked or corrupt: fall back to fixtures */ }
  return fresh();
}

let state = load();
const listeners = new Set<() => void>();

function set(next: StoredTask[]) {
  state = next;
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* demo still works in memory */ }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => state;

/** Current tasks (fixtures + session changes). */
export function useTasks(): StoredTask[] {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export function useTask(id: string | undefined): StoredTask | undefined {
  return useTasks().find((t) => t.id === id);
}

/** Patch one task; `patch` receives the current task so list fields can be appended safely. */
export function updateTask(id: string, patch: (t: StoredTask) => Partial<StoredTask>) {
  set(state.map((t) => (t.id === id ? { ...t, ...patch(t) } : t)));
}

export function resetTasks() {
  set(fresh());
}
