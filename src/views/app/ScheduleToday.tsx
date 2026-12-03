import { useState } from "react";
import { Link } from "@/lib/router";
import { CalendarDays, CalendarX2, ChevronLeft, ChevronRight, ClipboardCheck, MapPin } from "lucide-react";
import { Card, EmptyState, ErrorState, PageHeader, SkeletonList, SyncNote } from "../../components/ui/display";
import { Button, ButtonLink, IconButton } from "../../components/ui/Button";
import { KindBadge, ScheduleViewLinks, SourceChip, StatusBadge, eventStatus } from "../../components/schedule/schedule";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { DEMO_NOW, addDays, dayNum, longDate, relative, sameDay, time, weekStart, weekday } from "../../lib/format";
import { courseById, events, tasks } from "../../lib/fixtures";

export default function ScheduleToday() {
  const view = useViewState();
  const { toast, markSynced } = useDemo();
  const mock = useMockAction();
  const [offset, setOffset] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const date = addDays(DEMO_NOW, offset);

  const header = <PageHeader title="Jadwal" description={longDate(DEMO_NOW)} />;
  if (view === "loading") return <>{header}<ScheduleViewLinks current="hari" /><SkeletonList rows={3} label="Memuat jadwal" /></>;
  if (view === "error") return <>{header}<ScheduleViewLinks current="hari" /><ErrorState onRetry={() => toast("Mencoba memuat ulang jadwal (demo)")} /></>;

  const src = view === "empty" ? [] : events;
  const dayEvents = src.filter((e) => e.kind !== "tugas" && sameDay(e.startsAt, date)).sort((a, b) => +a.startsAt - +b.startsAt);
  const dueTasks = view === "empty" ? [] : tasks.filter((t) => t.dueAt && t.status !== "done" && sameDay(t.dueAt, date));
  const isToday = offset === 0;
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(DEMO_NOW), i));
  const todayIdx = week.findIndex((d) => sameDay(d, DEMO_NOW));

  const refresh = () => {
    setRefreshing(true);
    mock(null)
      .then(() => { markSynced(); toast("Jadwal diperbarui (demo)", "success"); })
      .catch(() => toast("Jadwal belum dapat diperbarui. Periksa koneksi.", "error"))
      .finally(() => setRefreshing(false));
  };

  const dateNav = (
    <div className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface p-1.5">
      <IconButton label="Hari sebelumnya" onClick={() => setOffset((o) => o - 1)}><ChevronLeft aria-hidden className="size-5" /></IconButton>
      <p aria-live="polite" className="min-w-0 flex-1 text-center text-label font-semibold">
        {isToday && <span className="mr-1 text-primary">Hari ini ·</span>}{longDate(date)}
      </p>
      <IconButton label="Hari berikutnya" onClick={() => setOffset((o) => o + 1)}><ChevronRight aria-hidden className="size-5" /></IconButton>
      {!isToday && <Button variant="tertiary" size="sm" onClick={() => setOffset(0)}>Hari ini</Button>}
    </div>
  );

  return (
    <>
      {header}
      <ScheduleViewLinks current="hari" />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px] lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 max-w-[760px]">
          {dateNav}
          {view === "stale" && <div className="mb-4"><SyncNote stale onRefresh={refresh} refreshing={refreshing} /></div>}

          <section aria-labelledby="jadwal-kelas">
            <h2 id="jadwal-kelas" className="mb-3 text-h2 font-bold">Kelas <span className="text-label font-semibold text-muted tabular">{dayEvents.length}</span></h2>
            {dayEvents.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<CalendarX2 />}
                  title={isToday ? "Tidak ada kelas hari ini" : "Tidak ada kelas di hari ini"}
                  action={<div className="flex flex-wrap justify-center gap-2"><ButtonLink to="/app/kalender" variant="secondary">Buka kalender</ButtonLink><ButtonLink to="/app/jadwal/semester" variant="tertiary">Lihat jadwal semester</ButtonLink></div>}
                >
                  Belum ada sesi kuliah atau praktikum pada {longDate(date)} di data contoh.
                </EmptyState>
              </Card>
            ) : (
              <ol className="flex flex-col gap-3">
                {dayEvents.map((e) => {
                  const c = courseById(e.courseId);
                  return (
                    <li key={e.id}>
                      <Link to={`/app/kelas/${e.courseId}`} className="flex gap-4 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
                        <div className="w-14 shrink-0 text-label tabular">
                          <p className="font-bold">{time(e.startsAt)}</p>
                          {e.endsAt && <p className="text-muted">{time(e.endsAt)}</p>}
                        </div>
                        <div className="min-w-0 flex-1 border-l border-line pl-4">
                          <p className="text-body font-semibold [overflow-wrap:anywhere]">{e.title}</p>
                          <p className="text-label text-muted">{c?.code}{c?.section ? ` · Kelas ${c.section}` : ""}{c ? ` · ${c.sks} SKS` : ""}</p>
                          {e.room && <p className="mt-1 flex items-center gap-1 text-label text-muted"><MapPin aria-hidden className="size-4" />{e.room}</p>}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <StatusBadge status={eventStatus(e)} />
                            <KindBadge kind={e.kind} />
                            <SourceChip source={e.source} />
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {dueTasks.length > 0 && (
            <section aria-labelledby="jadwal-tugas" className="mt-8">
              <h2 id="jadwal-tugas" className="mb-3 text-h2 font-bold">Tenggat tugas <span className="text-label font-semibold text-muted tabular">{dueTasks.length}</span></h2>
              <ul className="flex flex-col gap-2">
                {dueTasks.map((t) => (
                  <li key={t.id}>
                    <Link to={`/app/tugas/${t.id}`} className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
                      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-yellow-soft text-yellow-ink"><ClipboardCheck className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold [overflow-wrap:anywhere]">{t.title}</span>
                        <span className="block text-label text-muted">{courseById(t.courseId)?.title} · pukul <span className="tabular">{time(t.dueAt!)}</span> · {relative(t.dueAt!)}</span>
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view !== "stale" && <div className="mt-6"><SyncNote onRefresh={refresh} refreshing={refreshing} /></div>}
        </div>

        <aside aria-label="Ringkasan minggu" className="hidden md:block">
          <Card className="p-4">
            <h2 className="mb-3 flex items-center gap-2 text-h3 font-bold"><CalendarDays aria-hidden className="size-5 text-primary" />Minggu ini</h2>
            <ul className="grid grid-cols-7 gap-1">
              {week.map((d, i) => {
                const n = src.filter((e) => e.kind !== "tugas" && sameDay(e.startsAt, d)).length;
                const sel = sameDay(d, date);
                const today = sameDay(d, DEMO_NOW);
                return (
                  <li key={+d}>
                    <button
                      type="button"
                      onClick={() => setOffset(i - todayIdx)}
                      aria-pressed={sel}
                      aria-label={`${longDate(d)}, ${n} kelas${today ? ", hari ini" : ""}`}
                      className={`flex min-h-14 w-full flex-col items-center justify-center rounded-md text-caption ${sel ? "bg-primary text-on-primary" : today ? "bg-green-soft text-primary" : "hover:bg-subtle"}`}
                    >
                      <span aria-hidden>{weekday(d)}</span>
                      <span aria-hidden className="text-label font-bold tabular">{dayNum(d)}</span>
                      <span aria-hidden className={`mt-0.5 size-1.5 rounded-full ${n ? (sel ? "bg-white" : "bg-primary") : "bg-transparent"}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-label">
              <div><dt className="text-muted">Kelas minggu ini</dt><dd className="text-h2 font-bold tabular">{src.filter((e) => e.kind !== "tugas" && week.some((d) => sameDay(d, e.startsAt))).length}</dd></div>
              <div><dt className="text-muted">Tenggat minggu ini</dt><dd className="text-h2 font-bold tabular">{src.filter((e) => e.kind === "tugas" && week.some((d) => sameDay(d, e.startsAt))).length}</dd></div>
            </dl>
            <ButtonLink to="/app/kalender" variant="secondary" className="mt-4 w-full">Buka kalender</ButtonLink>
          </Card>
        </aside>
      </div>
    </>
  );
}
