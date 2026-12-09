import { useEffect, useState } from "react";
import { Link } from "@/lib/router";
import { apiGetAllPages } from "@/lib/api";
import { CalendarDays, CalendarX2, ChevronLeft, ChevronRight, ClipboardCheck, MapPin } from "lucide-react";
import { Card, EmptyState, ErrorState, PageHeader, SkeletonList, SyncNote } from "../../components/ui/display";
import { Button, ButtonLink, IconButton } from "../../components/ui/Button";
import { KindBadge, ScheduleViewLinks, SourceChip, StatusBadge, eventStatus } from "../../components/schedule/schedule";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { DEMO_NOW, addDays, dayNum, longDate, relative, sameDay, time, weekStart, weekday } from "../../lib/format";
import { courseById, events, tasks, type ScheduleEvent, type Task } from "../../lib/fixtures";

interface ScheduleEventResponse {
  id: string;
  courseId: string;
  title: string;
  kind: "kuliah" | "praktikum";
  startsAt: string;
  endsAt: string | null;
  room: string | null;
  source: string;
  courseCode: string;
  section: string;
  sks: number;
}

interface TaskResponse { id: string; courseId: string; title: string; dueAt: string | null; status: Task["status"] }
type DisplayEvent = ScheduleEvent & { courseCode?: string; section?: string; sks?: number };
type DueTask = Pick<Task, "id" | "courseId" | "title" | "status"> & { dueAt: Date | null };

function mapEvent(event: ScheduleEventResponse): DisplayEvent {
  return {
    ...event,
    kind: event.kind,
    startsAt: new Date(event.startsAt),
    endsAt: event.endsAt ? new Date(event.endsAt) : undefined,
    room: event.room ?? undefined,
    source: event.source,
    lastUpdatedAt: new Date(event.startsAt),
  };
}

export default function ScheduleToday() {
  const demoView = useViewState();
  const { toast, markSynced, demoMode } = useDemo();
  const mock = useMockAction();
  const [offset, setOffset] = useState(0);
  const [now] = useState(() => demoMode ? DEMO_NOW : new Date());
  const [apiEvents, setApiEvents] = useState<DisplayEvent[]>([]);
  const [apiTasks, setApiTasks] = useState<DueTask[]>([]);
  const [loadedRequestKey, setLoadedRequestKey] = useState("");
  const [failedRequestKey, setFailedRequestKey] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const date = addDays(now, offset);
  const weekStartDate = weekStart(date);
  const weekEndDate = addDays(weekStartDate, 7);
  const rangeKey = `${weekStartDate.toISOString()}|${weekEndDate.toISOString()}`;
  const requestKey = `${rangeKey}|${refreshToken}`;
  const remoteLoading = !demoMode && loadedRequestKey !== requestKey && failedRequestKey !== requestKey;
  const remoteError = !demoMode && failedRequestKey === requestKey;

  useEffect(() => {
    if (demoMode) return;
    const controller = new AbortController();
    const [from, to] = rangeKey.split("|");
    const scheduleParams = new URLSearchParams({ from, to });
    const taskParams = new URLSearchParams({ dueFrom: from, dueTo: to });
    Promise.all([
      apiGetAllPages<ScheduleEventResponse>("/api/v1/schedule/events", scheduleParams, controller.signal),
      apiGetAllPages<TaskResponse>("/api/v1/tasks", taskParams, controller.signal),
    ]).then(([schedule, taskRows]) => {
      setApiEvents(schedule.map(mapEvent));
      setApiTasks(taskRows.map((task) => ({
        ...task,
        dueAt: task.dueAt ? new Date(task.dueAt) : null,
      })));
      setLoadedRequestKey(requestKey);
      setFailedRequestKey("");
    }).catch(() => {
      if (!controller.signal.aborted) setFailedRequestKey(requestKey);
    });

    return () => controller.abort();
  }, [demoMode, rangeKey, requestKey]);

  const view = demoMode ? demoView : remoteLoading ? "loading" : remoteError ? "error" : "normal";
  const header = <PageHeader title="Jadwal" description={longDate(now)} />;
  if (view === "loading") return <>{header}<ScheduleViewLinks current="hari" /><SkeletonList rows={3} label="Memuat jadwal" /></>;
  if (view === "error") return <>{header}<ScheduleViewLinks current="hari" /><ErrorState title="Jadwal belum dapat dimuat" onRetry={() => setRefreshToken((value) => value + 1)} /></>;

  const src: DisplayEvent[] = demoMode ? (view === "empty" ? [] : events) : apiEvents;
  const weekTasks: DueTask[] = demoMode ? (view === "empty" ? [] : tasks) : apiTasks;
  const dayEvents = src.filter((event) => event.kind !== "tugas" && sameDay(event.startsAt, date)).sort((a, b) => +a.startsAt - +b.startsAt);
  const dueTasks = weekTasks.filter((task) => task.dueAt && task.status !== "done" && sameDay(task.dueAt, date));
  const isToday = sameDay(date, now);
  const week = Array.from({ length: 7 }, (_, index) => addDays(weekStartDate, index));
  const refresh = () => {
    if (!demoMode) {
      setRefreshToken((value) => value + 1);
      return;
    }
    setRefreshing(true);
    mock(null)
      .then(() => { markSynced(); toast("Jadwal diperbarui (demo)", "success"); })
      .catch(() => toast("Jadwal belum dapat diperbarui. Periksa koneksi.", "error"))
      .finally(() => setRefreshing(false));
  };

  const dateNav = (
    <div className="mb-4 flex items-center gap-2 rounded-lg border border-line bg-surface p-1.5">
      <IconButton label="Hari sebelumnya" onClick={() => setOffset((value) => value - 1)}><ChevronLeft aria-hidden className="size-5" /></IconButton>
      <p aria-live="polite" className="min-w-0 flex-1 text-center text-label font-semibold">
        {isToday && <span className="mr-1 text-primary">Hari ini ·</span>}{longDate(date)}
      </p>
      <IconButton label="Hari berikutnya" onClick={() => setOffset((value) => value + 1)}><ChevronRight aria-hidden className="size-5" /></IconButton>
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
          {view === "stale" && <div className="mb-4"><SyncNote stale onRefresh={refresh} refreshing={refreshing || remoteLoading} /></div>}

          <section aria-labelledby="jadwal-kelas">
            <h2 id="jadwal-kelas" className="mb-3 text-h2 font-bold">Kelas <span className="text-label font-semibold text-muted tabular">{dayEvents.length}</span></h2>
            {dayEvents.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<CalendarX2 />}
                  title={isToday ? "Tidak ada kelas hari ini" : "Tidak ada kelas di hari ini"}
                  action={<div className="flex flex-wrap justify-center gap-2"><ButtonLink to="/app/kalender" variant="secondary">Buka kalender</ButtonLink><ButtonLink to="/app/jadwal/semester" variant="tertiary">Lihat jadwal semester</ButtonLink></div>}
                >
                  {demoMode ? `Belum ada sesi kuliah atau praktikum pada ${longDate(date)} di data contoh.` : `Belum ada sesi kuliah atau praktikum pada ${longDate(date)}.`}
                </EmptyState>
              </Card>
            ) : (
              <ol className="flex flex-col gap-3">
                {dayEvents.map((event) => {
                  const course = demoMode ? courseById(event.courseId) : null;
                  const code = event.courseCode ?? course?.code;
                  const section = event.section ?? course?.section;
                  const sks = event.sks ?? course?.sks;
                  return (
                    <li key={event.id}>
                      <Link to={`/app/kelas/${event.courseId}`} className="flex gap-4 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
                        <div className="w-14 shrink-0 text-label tabular">
                          <p className="font-bold">{time(event.startsAt)}</p>
                          {event.endsAt && <p className="text-muted">{time(event.endsAt)}</p>}
                        </div>
                        <div className="min-w-0 flex-1 border-l border-line pl-4">
                          <p className="text-body font-semibold [overflow-wrap:anywhere]">{event.title}</p>
                          <p className="text-label text-muted">{code}{section ? ` · Kelas ${section}` : ""}{sks ? ` · ${sks} SKS` : ""}</p>
                          {event.room && <p className="mt-1 flex items-center gap-1 text-label text-muted"><MapPin aria-hidden className="size-4" />{event.room}</p>}
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <StatusBadge status={eventStatus(event, now, src)} />
                            <KindBadge kind={event.kind} />
                            <SourceChip source={event.source} />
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
                {dueTasks.map((task) => (
                  <li key={task.id}>
                    <Link to={`/app/tugas/${task.id}`} className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
                      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-yellow-soft text-yellow-ink"><ClipboardCheck className="size-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold [overflow-wrap:anywhere]">{task.title}</span>
                        <span className="block text-label text-muted">{demoMode ? courseById(task.courseId)?.title : task.courseId} · pukul <span className="tabular">{time(task.dueAt!)}</span> · {relative(task.dueAt!, now)}</span>
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view !== "stale" && <div className="mt-6"><SyncNote onRefresh={refresh} refreshing={refreshing || remoteLoading} /></div>}
        </div>

        <aside aria-label="Ringkasan minggu" className="hidden md:block">
          <Card className="p-4">
            <h2 className="mb-3 flex items-center gap-2 text-h3 font-bold"><CalendarDays aria-hidden className="size-5 text-primary" />Minggu ini</h2>
            <ul className="grid grid-cols-7 gap-1">
              {week.map((day) => {
                const count = src.filter((event) => event.kind !== "tugas" && sameDay(event.startsAt, day)).length;
                const selected = sameDay(day, date);
                const today = sameDay(day, now);
                return (
                  <li key={+day}>
                    <button
                      type="button"
                      onClick={() => setOffset(Math.round((day.getTime() - now.getTime()) / 86_400_000))}
                      aria-pressed={selected}
                      className={`flex min-h-14 w-full flex-col items-center justify-center rounded-md text-caption ${selected ? "bg-primary text-on-primary" : today ? "bg-green-soft text-primary" : "hover:bg-subtle"}`}
                    >
                      <span className="sr-only">{`${longDate(day)}, ${count} kelas${today ? ", hari ini" : ""}`}</span>
                      <span aria-hidden>{weekday(day)}</span>
                      <span aria-hidden className="text-label font-bold tabular">{dayNum(day)}</span>
                      <span aria-hidden className={`mt-0.5 size-1.5 rounded-full ${count ? (selected ? "bg-white" : "bg-primary") : "bg-transparent"}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-label">
              <div><dt className="text-muted">Kelas minggu ini</dt><dd className="text-h2 font-bold tabular">{src.filter((event) => event.kind !== "tugas" && week.some((day) => sameDay(day, event.startsAt))).length}</dd></div>
              <div><dt className="text-muted">Tenggat minggu ini</dt><dd className="text-h2 font-bold tabular">{weekTasks.filter((task) => task.dueAt && week.some((day) => sameDay(day, task.dueAt!))).length}</dd></div>
            </dl>
            <ButtonLink to="/app/kalender" variant="secondary" className="mt-4 w-full">Buka kalender</ButtonLink>
          </Card>
        </aside>
      </div>
    </>
  );
}
