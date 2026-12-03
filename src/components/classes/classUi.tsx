// Shared pieces for Kelas, Kelas diarsipkan, Detail kelas and Detail presensi.
import { useSearchParams } from "@/lib/router";
import { Link } from "@/lib/router";
import {
  BookX, CalendarClock, CheckCircle2, CircleSlash, Clock, ClipboardList, HeartPulse, Info, ListChecks, MoreVertical, UserRound, Users, type LucideIcon,
} from "lucide-react";
import { Badge, EmptyState, type Tone } from "../ui/display";
import { ButtonLink, IconButton } from "../ui/Button";
import { Menu, type MenuItem } from "../ui/overlay";
import { events, terms, type Course, type PresenceState } from "../../lib/fixtures";
import { DEMO_NOW, relative, shortDate, time } from "../../lib/format";
import { useDemo } from "../../lib/demo";
import { useTasks } from "../tasks/taskStore";
import type { ApiClassRecord } from "../../lib/classes-data";

export const termLabel = (id: string) => terms.find((t) => t.id === id)?.label ?? id;

/** Clears the demo page state (?state= and the demo panel) so "Coba lagi" / refresh returns to normal. */
export function useResetView() {
  const [params, setParams] = useSearchParams();
  const { setViewState } = useDemo();
  return () => {
    setViewState("normal");
    if (params.has("state")) { params.delete("state"); setParams(params, { replace: true }); }
  };
}

const strip: Record<Course["color"], string> = { green: "bg-primary", yellow: "bg-yellow", info: "bg-info", forest: "bg-forest" };

export function CourseCard({ course }: { course: Course }) {
  const tasks = useTasks();
  const next = events
    .filter((e) => e.courseId === course.id && e.kind !== "tugas" && (e.endsAt ?? e.startsAt) >= DEMO_NOW)
    .sort((a, b) => +a.startsAt - +b.startsAt)[0];
  const task = tasks
    .filter((t) => t.courseId === course.id && t.status !== "done" && t.dueAt && t.dueAt >= DEMO_NOW)
    .sort((a, b) => +a.dueAt! - +b.dueAt!)[0];
  const a = course.attendance;
  const items: MenuItem[] = [
    { label: "Lihat tugas", icon: <ClipboardList aria-hidden className="size-5" />, to: `/app/tugas?kelas=${course.id}` },
    { label: "Lihat peserta", icon: <Users aria-hidden className="size-5" />, to: `/app/kelas/${course.id}?tab=peserta` },
    ...(a ? [{ label: "Lihat presensi", icon: <ListChecks aria-hidden className="size-5" />, to: `/app/kelas/${course.id}/presensi` }] : []),
  ];
  return (
    <article className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors duration-[120ms] hover:border-control">
      <span aria-hidden className={`h-1.5 ${strip[course.color]}`} />
      <div className="flex items-start gap-2 p-4 pb-3">
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold text-muted [overflow-wrap:anywhere]">
            {course.code} · Kelas {course.section} · {course.sks} SKS
          </p>
          <h3 className="mt-0.5 text-h3 font-bold [overflow-wrap:anywhere]">
            {/* One main link; the stretched ::after makes the whole card clickable without nesting the menu inside it. */}
            <Link to={`/app/kelas/${course.id}`} className="after:absolute after:inset-0 after:content-[''] hover:underline">{course.title}</Link>
          </h3>
          <p className="text-caption text-muted">{termLabel(course.termId)}</p>
        </div>
        <div className="relative z-10 -mt-1 -mr-2">
          <Menu label={`Menu ${course.title}`} items={items} trigger={<IconButton label={`Opsi ${course.title}`} tooltip={false}><MoreVertical aria-hidden className="size-5" /></IconButton>} />
        </div>
      </div>
      <dl className="flex flex-col gap-1.5 px-4 pb-4 text-label">
        {course.instructor && <Meta icon={UserRound} label="Dosen">{course.instructor}</Meta>}
        {course.method && <Meta icon={Info} label="Metode">{course.method}{course.room ? ` · ${course.room}` : ""}</Meta>}
        {next && <Meta icon={CalendarClock} label="Jadwal berikutnya">{shortDate(next.startsAt)}, {time(next.startsAt)} WIB</Meta>}
        {a && <Meta icon={CheckCircle2} label="Kehadiran">{a.hadir} dari {a.held} sesi (demo)</Meta>}
      </dl>
      {task && (
        <p className="mt-auto flex items-start gap-2 border-t border-line bg-subtle/60 px-4 py-3 text-caption">
          <Clock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
          <span className="min-w-0 [overflow-wrap:anywhere]"><span className="font-semibold">{task.title}</span> · {relative(task.dueAt!)}</span>
        </p>
      )}
      {course.archived && <div className="px-4 pb-4"><Badge>Diarsipkan</Badge></div>}
    </article>
  );
}

/** Owner-scoped API card. It deliberately renders only fields supplied by the class API. */
export function ApiCourseCard({ course }: { course: ApiClassRecord }) {
  const event = course.events[0];
  return (
    <article className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors duration-[120ms] hover:border-control">
      <span aria-hidden className="h-1.5 bg-primary" />
      <div className="flex items-start gap-2 p-4 pb-3">
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold text-muted [overflow-wrap:anywhere]">
            {course.code} · Kelas {course.section} · {course.sks} SKS
          </p>
          <h3 className="mt-0.5 text-h3 font-bold [overflow-wrap:anywhere]">
            <Link to={`/app/kelas/${course.id}`} className="hover:underline">{course.title}</Link>
          </h3>
          <p className="text-caption text-muted">{course.termLabel}</p>
        </div>
        {course.archived && <Badge>Diarsipkan</Badge>}
      </div>
      <dl className="flex flex-col gap-1.5 px-4 pb-4 text-label">
        {event
          ? <Meta icon={CalendarClock} label="Jadwal tercatat">{shortDate(new Date(event.startsAt))}, {time(new Date(event.startsAt))} WIB{event.room ? ` · ${event.room}` : ""}</Meta>
          : <Meta icon={CalendarClock} label="Jadwal">Belum tersedia</Meta>}
      </dl>
    </article>
  );
}

function Meta({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export const presence: Record<PresenceState, { label: string; tone: Tone; Icon: LucideIcon }> = {
  hadir: { label: "Hadir", tone: "success", Icon: CheckCircle2 },
  izin: { label: "Izin", tone: "info", Icon: Info },
  sakit: { label: "Sakit", tone: "warning", Icon: HeartPulse },
  alpa: { label: "Alpa", tone: "danger", Icon: CircleSlash },
  belum: { label: "Belum dilaksanakan", tone: "neutral", Icon: Clock },
};

export function PresenceBadge({ state }: { state: PresenceState }) {
  const p = presence[state];
  return <Badge tone={p.tone} icon={<p.Icon aria-hidden className="size-3.5" />}>{p.label}</Badge>;
}

/** Forest focus panel with the attendance summary (one per page). */
export function AttendanceSummary({ course, actions }: { course: Course; actions?: React.ReactNode }) {
  const a = course.attendance!;
  const stats: [PresenceState, number][] = [["hadir", a.hadir], ["sakit", a.sakit], ["izin", a.izin], ["alpa", a.alpa]];
  return (
    <section aria-labelledby="att-h" className="rounded-[20px] bg-forest p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="att-h" className="text-label font-semibold text-on-forest-muted">Kehadiran</h2>
        <span className="rounded-full border border-dashed border-white/60 px-2 text-caption font-semibold">Data contoh</span>
      </div>
      <p className="mt-1 text-h2 font-bold tabular">{a.hadir} dari {a.held} sesi</p>
      <p className="text-caption text-on-forest-muted">{a.held} dari {a.total} pertemuan sudah dilaksanakan</p>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map(([k, n]) => {
          const P = presence[k].Icon;
          return (
            <li key={k} className="flex items-center gap-2 rounded-md bg-white/10 px-3 py-2">
              <P aria-hidden className="size-4 shrink-0" />
              <span className="text-label">{presence[k].label}</span>
              <span className="ml-auto text-label font-bold tabular">{n}</span>
            </li>
          );
        })}
      </ul>
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}

export function CourseNotFound() {
  return (
    <EmptyState icon={<BookX />} title="Kelas tidak ditemukan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke daftar kelas</ButtonLink>}>
      Tautan ini mengarah ke kelas yang tidak ada di data contoh, atau kelas sudah dihapus.
    </EmptyState>
  );
}
