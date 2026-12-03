// Shared bits for S01/S02/S03: event kind/source labels, per-event status on the demo clock, view links.
import { Link } from "@/lib/router";
import { BookOpen, CalendarClock, CheckCircle2, CircleDot, ClipboardCheck, Clock, FlaskConical, type LucideIcon } from "lucide-react";
import { Badge, type Tone } from "../ui/display";
import { DEMO_NOW } from "../../lib/format";
import { events, type EventKind, type ScheduleEvent } from "../../lib/fixtures";

export const kindMeta: Record<EventKind, { label: string; icon: LucideIcon; tone: Tone; bar: string }> = {
  kuliah: { label: "Kuliah", icon: BookOpen, tone: "success", bar: "border-l-primary bg-green-soft" },
  praktikum: { label: "Praktikum", icon: FlaskConical, tone: "info", bar: "border-l-info bg-info-soft" },
  tugas: { label: "Tugas", icon: ClipboardCheck, tone: "warning", bar: "border-l-yellow bg-yellow-soft" },
};

export function KindBadge({ kind }: { kind: EventKind }) {
  const m = kindMeta[kind];
  return <Badge tone={m.tone} icon={<m.icon aria-hidden className="size-3.5" />}>{m.label}</Badge>;
}

export function SourceChip({ source }: { source: string }) {
  return <span className="inline-flex min-h-6 items-center rounded-full border border-line px-2 text-caption text-muted">{source}</span>;
}

export type EventStatus = "now" | "next" | "done" | "later";
/** The single next upcoming session (any day) is "Berikutnya"; others in the future are "Terjadwal". */
export function eventStatus(e: ScheduleEvent, now = DEMO_NOW, scheduleEvents: readonly ScheduleEvent[] = events): EventStatus {
  const end = e.endsAt ?? e.startsAt;
  if (end <= now) return "done";
  if (e.startsAt <= now) return "now";
  const next = scheduleEvents.filter((x) => x.kind !== "tugas" && x.startsAt > now).sort((a, b) => +a.startsAt - +b.startsAt)[0];
  return next?.id === e.id ? "next" : "later";
}

const statusMeta: Record<EventStatus, { label: string; icon: LucideIcon; tone: Tone }> = {
  now: { label: "Sedang berlangsung", icon: CircleDot, tone: "success" },
  next: { label: "Berikutnya", icon: Clock, tone: "info" },
  done: { label: "Selesai", icon: CheckCircle2, tone: "neutral" },
  later: { label: "Terjadwal", icon: CalendarClock, tone: "neutral" },
};
export function StatusBadge({ status }: { status: EventStatus }) {
  const m = statusMeta[status];
  return <Badge tone={m.tone} icon={<m.icon aria-hidden className="size-3.5" />}>{m.label}</Badge>;
}

/** Hari ini | Semester | Kalender as page links (they are separate routes, so links rather than a radiogroup). */
export function ScheduleViewLinks({ current }: { current: "hari" | "semester" | "kalender" }) {
  const items = [
    { key: "hari", label: "Hari ini", to: "/app/jadwal" },
    { key: "semester", label: "Semester", to: "/app/jadwal/semester" },
    { key: "kalender", label: "Kalender", to: "/app/kalender" },
  ] as const;
  return (
    <nav aria-label="Tampilan jadwal" className="mb-5 flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg bg-subtle p-1 hide-scrollbar">
      {items.map((it) => {
        const on = it.key === current;
        return (
          <Link
            key={it.key}
            to={it.to}
            aria-current={on ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-md px-4 text-label whitespace-nowrap transition-colors duration-[120ms] ${on ? "bg-surface font-bold text-ink shadow-float" : "font-medium text-muted hover:text-ink"}`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
