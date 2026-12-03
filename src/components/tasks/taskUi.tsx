// Task status rules and the task row shared by Tugas, Detail kelas (Asesmen) and, later, Beranda.
import { Link } from "@/lib/router";
import { CheckCircle2, ChevronRight, CircleAlert, Clock, FileText, Infinity as NoDue, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "../ui/display";
import { courseById } from "../../lib/fixtures";
import { DEMO_NOW, addDays, relative, shortDate, time, weekStart } from "../../lib/format";
import type { StoredTask } from "./taskStore";

const H48 = 48 * 3_600_000;

export const isOverdue = (t: StoredTask, now = DEMO_NOW) => t.status !== "done" && !!t.dueAt && t.dueAt < now;
/** Deadline passed and the fixture rule blocks late work (server rule BELUM DIPUTUSKAN). */
export const isBlocked = (t: StoredTask, now = DEMO_NOW) => !!t.dueAt && t.dueAt < now && !t.allowLate;

/** Which segment of the Tugas page a task belongs to. Unknown deadlines are never overdue. */
export type TaskTab = "assigned" | "missing" | "done";
export const taskTab = (t: StoredTask, now = DEMO_NOW): TaskTab => (t.status === "done" ? "done" : t.status === "not-submitted" || isOverdue(t, now) ? "missing" : "assigned");

export function taskState(t: StoredTask, now = DEMO_NOW): { label: string; tone: Tone; Icon: LucideIcon } {
  if (t.status === "done") return { label: "Selesai", tone: "success", Icon: CheckCircle2 };
  if (isOverdue(t, now)) return { label: "Terlambat", tone: "danger", Icon: CircleAlert };
  if (t.status === "not-submitted") return { label: "Belum diserahkan", tone: "danger", Icon: CircleAlert };
  if (!t.dueAt) return { label: "Tanpa tenggat", tone: "neutral", Icon: NoDue };
  if (t.dueAt.getTime() - now.getTime() < H48) return { label: "Tenggat dekat", tone: "warning", Icon: Clock };
  return { label: "Ditugaskan", tone: "neutral", Icon: FileText };
}

export function TaskStatusBadge({ task, now = DEMO_NOW }: { task: StoredTask; now?: Date }) {
  const s = taskState(task, now);
  return <Badge tone={s.tone} icon={<s.Icon aria-hidden className="size-3.5" />}>{s.label}</Badge>;
}

export const dueText = (t: StoredTask, now = DEMO_NOW) => (t.dueAt ? `${shortDate(t.dueAt)}, ${time(t.dueAt)} WIB · ${relative(t.dueAt, now)}` : "Tanpa tenggat");

export type GroupKey = "late" | "none" | "this" | "next" | "later" | "past";
export const groupLabels: Record<GroupKey, string> = {
  late: "Terlambat", none: "Tanpa batas waktu", this: "Minggu ini", next: "Minggu berikutnya", later: "Nanti", past: "Sebelumnya",
};
export function taskGroup(t: StoredTask, now = DEMO_NOW): GroupKey {
  if (!t.dueAt) return "none";
  if (t.dueAt < now) return t.status === "done" ? "past" : "late";
  const w = weekStart(now);
  if (t.dueAt < addDays(w, 7)) return "this";
  if (t.dueAt < addDays(w, 14)) return "next";
  return "later";
}

export function TaskRow({ task, showCourse = true, now = DEMO_NOW, courseLabel }: {
  task: StoredTask;
  showCourse?: boolean;
  now?: Date;
  courseLabel?: { code: string; title: string } | null;
}) {
  const course = courseLabel === undefined ? courseById(task.courseId) : courseLabel;
  return (
    <Link
      to={`/app/tugas/${task.id}`}
      className="flex min-h-[72px] items-start gap-3 rounded-lg border border-line bg-surface p-3 transition-colors duration-[120ms] hover:bg-subtle md:items-center"
    >
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary"><FileText className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-label font-semibold text-ink [overflow-wrap:anywhere]">{task.title}</span>
        {showCourse && course && <span className="block text-caption text-muted [overflow-wrap:anywhere]">{course.code} · {course.title}</span>}
        <span className="block text-caption text-muted tabular">{dueText(task, now)}</span>
        <span className="mt-1.5 block md:hidden"><TaskStatusBadge task={task} now={now} /></span>
      </span>
      <span className="hidden md:block"><TaskStatusBadge task={task} now={now} /></span>
      <ChevronRight aria-hidden className="mt-2.5 size-5 shrink-0 text-muted md:mt-0" />
    </Link>
  );
}
