// Shared pieces for Kelas, Kelas diarsipkan and Detail kelas.
import { Link } from "@/lib/router";
import { BookX, CalendarClock, type LucideIcon } from "lucide-react";
import { Badge, EmptyState } from "../ui/display";
import { ButtonLink } from "../ui/Button";
import { shortDate, time } from "../../lib/format";
import type { ApiClassRecord } from "../../lib/classes-data";

/** Next meeting of a class, or its first one when the semester has ended. */
export function nextMeeting(course: ApiClassRecord, now = new Date()) {
  return course.events.find((e) => new Date(e.endsAt ?? e.startsAt) >= now) ?? null;
}

export function ApiCourseCard({ course }: { course: ApiClassRecord }) {
  const event = nextMeeting(course);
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
          ? <Meta icon={CalendarClock} label="Pertemuan berikutnya">{shortDate(new Date(event.startsAt))}, {time(new Date(event.startsAt))} WIB{event.room ? ` · ${event.room}` : ""}</Meta>
          : <Meta icon={CalendarClock} label="Jadwal">Tidak ada pertemuan lagi</Meta>}
      </dl>
    </article>
  );
}

export function Meta({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
      <dt className="sr-only">{label}</dt>
      <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

export function CourseNotFound() {
  return (
    <EmptyState icon={<BookX />} title="Kelas tidak ditemukan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke daftar kelas</ButtonLink>}>
      Kelas ini tidak ada atau Anda tidak lagi terdaftar di dalamnya.
    </EmptyState>
  );
}
