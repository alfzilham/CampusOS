// Shared client-side types for academic data shown in the app shell.
export type Role = "student" | "student-assistant";

export interface User {
  id: string;
  displayName: string;
  initials: string;
  idLabel: string;
  programme: string;
  email: string;
  role: Role;
}

export interface Term { id: string; label: string; active: boolean }

export type EventKind = "kuliah" | "praktikum" | "tugas";
export interface ScheduleEvent {
  id: string;
  courseId: string;
  title: string;
  kind: EventKind;
  startsAt: Date;
  endsAt?: Date;
  room?: string;
  source: string;
  lastUpdatedAt?: Date;
  taskId?: string;
}

export type TaskStatus = "assigned" | "not-submitted" | "done";
export interface Attachment { id: string; name: string; kind: "pdf" | "doc" | "link" | "image" | "slide"; size?: string; href?: string }
export interface Comment { id: string; author: string; initials: string; body: string; at: Date }
export interface Task {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  category: string;
  points?: number;
  postedAt: Date;
  dueAt: Date | null;
  status: TaskStatus;
  allowLate: boolean;
  attachments: Attachment[];
  classComments: Comment[];
  privateComments: Comment[];
  source: string;
}
/** A task as read from the API, with room for the student's own work. */
export type StoredTask = Task & { work: Attachment[] };
