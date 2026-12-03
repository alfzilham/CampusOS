import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { CalendarX2, ChevronLeft, ChevronRight, FilterX, MapPin } from "lucide-react";
import { Button, ButtonLink, IconButton } from "../../components/ui/Button";
import { Card, EmptyState, ErrorState, PageHeader, Skeleton, SyncNote } from "../../components/ui/display";
import { Combobox, Segmented } from "../../components/ui/forms";
import { Dialog } from "../../components/ui/overlay";
import { KindBadge, ScheduleViewLinks, SourceChip, StatusBadge, eventStatus, kindMeta } from "../../components/schedule/schedule";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { DEMO_NOW, addDays, dayNum, longDate, plainDate, sameDay, time, weekStart, weekday, ymd } from "../../lib/format";
import { courses as fixtureCourses, events as fixtureEvents, type EventKind } from "../../lib/fixtures";
import { fetchCalendarData, type CalendarCourse, type CalendarEvent } from "../../lib/calendar-data";

const START = 7, END = 18, HOUR = 56; // grid 07:00–18:00, px per hour
const KINDS: EventKind[] = ["kuliah", "praktikum", "tugas"];
const hoursOf = (d: Date) => Number(time(d).slice(0, 2)) + Number(time(d).slice(3, 5)) / 60;

/** Greedy lanes so overlapping sessions sit side by side. shortcut: lane count is per day, not per overlap cluster; fine for a demo week. */
function lanes(list: CalendarEvent[]) {
  const ends: number[] = [];
  const lane = new Map<string, number>();
  for (const e of [...list].sort((a, b) => +a.startsAt - +b.startsAt)) {
    let l = ends.findIndex((x) => x <= +e.startsAt);
    if (l < 0) { l = ends.length; ends.push(0); }
    ends[l] = +(e.endsAt ?? e.startsAt);
    lane.set(e.id, l);
  }
  return { lane, n: Math.max(1, ends.length) };
}

function rangeLabel(s: Date, e: Date) {
  return ymd(s).slice(0, 7) === ymd(e).slice(0, 7) ? `${dayNum(s)}–${plainDate(e)}` : `${plainDate(s).replace(/ \d{4}$/, "")} – ${plainDate(e)}`;
}

export default function Calendar() {
  const view = useViewState();
  const { toast, markSynced, demoMode, authReady, user } = useDemo();
  const mock = useMockAction();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selected, setSelected] = useState(() => demoMode ? DEMO_NOW : new Date());
  const [course, setCourse] = useState("all");
  const [kinds, setKinds] = useState<EventKind[]>(KINDS);
  const [mode, setMode] = useState<"agenda" | "minggu">(() => (typeof matchMedia !== "undefined" && matchMedia("(min-width: 1024px)").matches ? "minggu" : "agenda"));
  const [open, setOpen] = useState<CalendarEvent | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [requestVersion, setRequestVersion] = useState(0);
  const [remote, setRemote] = useState<{
    key: string;
    status: "ready" | "error";
    events: CalendarEvent[];
    courses: CalendarCourse[];
  }>({ key: "", status: "error", events: [], courses: [] });
  const stripRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const now = demoMode ? DEMO_NOW : new Date();
  const base = addDays(weekStart(now), weekOffset * 7);
  const to = addDays(base, 7);
  const rangeKey = `${base.toISOString()}/${to.toISOString()}`;
  const requestKey = `${rangeKey}/${requestVersion}`;
  const remoteIsCurrent = remote.key === requestKey;

  useEffect(() => {
    if (demoMode || !authReady || !user) return;
    const controller = new AbortController();
    const [fromIso, toIso] = rangeKey.split("/") as [string, string];
    void fetchCalendarData(new Date(fromIso), new Date(toIso), controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRemote({ key: requestKey, status: "ready", ...data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setRemote({ key: requestKey, status: "error", events: [], courses: [] });
      })
      .finally(() => {
        if (!controller.signal.aborted) setRefreshing(false);
      });
    return () => controller.abort();
  }, [authReady, demoMode, rangeKey, requestKey, user]);

  const days = Array.from({ length: 7 }, (_, i) => addDays(base, i));
  const goWeek = (n: number) => {
    const next = n === 0 ? 0 : weekOffset + n;
    setWeekOffset(next);
    setSelected(next === 0 ? now : addDays(weekStart(now), next * 7));
  };

  const displayView = demoMode
    ? view
    : !authReady || !remoteIsCurrent || (remote.status === "ready" && refreshing)
      ? "loading"
      : remote.status === "error"
        ? "error"
        : "normal";
  const sourceEvents: CalendarEvent[] = useMemo(
    () => demoMode ? fixtureEvents : remoteIsCurrent ? remote.events : [],
    [demoMode, remote.events, remoteIsCurrent],
  );
  const calendarCourses = useMemo(
    () => demoMode
      ? fixtureCourses.filter((item) => !item.archived).map(({ id, code, title }) => ({ id, code, title }))
      : remoteIsCurrent ? remote.courses : [],
    [demoMode, remote.courses, remoteIsCurrent],
  );
  const courseById = useMemo(() => {
    const result = new Map(calendarCourses.map((item) => [item.id, item]));
    for (const event of sourceEvents) {
      if (event.kind !== "tugas" && !result.has(event.courseId)) {
        result.set(event.courseId, { id: event.courseId, code: event.courseCode ?? event.courseId, title: event.title });
      }
    }
    return result;
  }, [calendarCourses, sourceEvents]);
  const courseOptions = [...courseById.values()].sort((a, b) => a.code.localeCompare(b.code, "id"));
  const weekEvents = displayView === "empty" ? [] : sourceEvents.filter((e) => days.some((d) => sameDay(d, e.startsAt)));
  const shown = weekEvents.filter((e) => kinds.includes(e.kind) && (course === "all" || e.courseId === course));
  const filtered = course !== "all" || kinds.length !== KINDS.length;
  const resetFilters = () => { setCourse("all"); setKinds(KINDS); };
  const onDay = (d: Date) => shown.filter((e) => sameDay(e.startsAt, d)).sort((a, b) => +a.startsAt - +b.startsAt);

  const refresh = async () => {
    if (!demoMode) {
      setRefreshing(true);
      setRequestVersion((version) => version + 1);
      return;
    }
    setRefreshing(true);
    try {
      await mock(null);
      markSynced();
      toast("Kalender diperbarui (demo)", "success");
    } catch {
      toast("Kalender belum dapat diperbarui. Periksa koneksi.", "error");
    } finally {
      setRefreshing(false);
    }
  };

  const stripKey = (e: KeyboardEvent, i: number) => {
    const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
    if (j < 0 || j > 6) return;
    e.preventDefault();
    setSelected(days[j]);
    stripRefs.current[j]?.focus();
  };

  const toolbar = (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => goWeek(0)} disabled={weekOffset === 0 && sameDay(selected, now)}>Hari ini</Button>
        <IconButton label="Minggu sebelumnya" onClick={() => goWeek(-1)}><ChevronLeft aria-hidden className="size-5" /></IconButton>
        <IconButton label="Minggu berikutnya" onClick={() => goWeek(1)}><ChevronRight aria-hidden className="size-5" /></IconButton>
        <h2 aria-live="polite" className="min-w-0 text-h3 font-bold tabular">{rangeLabel(days[0], days[6])}</h2>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <Combobox
          label="Filter kelas" hideLabel className="md:w-64" value={course} onChange={setCourse}
          options={[{ value: "all", label: "Semua kelas" }, ...courseOptions.map((c) => ({ value: c.id, label: `${c.code} · ${c.title}` }))]}
        />
        <div role="group" aria-label="Jenis acara" className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => {
            const on = kinds.includes(k), m = kindMeta[k];
            return (
              <button
                key={k} type="button" aria-pressed={on}
                onClick={() => setKinds((ks) => (on ? ks.filter((x) => x !== k) : [...ks, k]))}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-label ${on ? "border-primary bg-green-soft font-semibold text-primary" : "border-control bg-surface text-muted hover:text-ink"}`}
              >
                <m.icon aria-hidden className="size-4" />{m.label}
              </button>
            );
          })}
        </div>
        {filtered && <Button variant="tertiary" size="sm" onClick={resetFilters}>Atur ulang filter</Button>}
        <div className="md:ml-auto">
          <Segmented label="Tampilan kalender" value={mode} onChange={setMode} options={[{ value: "agenda", label: "Agenda" }, { value: "minggu", label: "Minggu" }]} />
        </div>
      </div>
    </div>
  );

  const header = <PageHeader title="Kalender" description="Kuliah, praktikum dan tenggat tugas dalam satu minggu." />;
  if (displayView === "loading")
    return <>{header}<ScheduleViewLinks current="kalender" />{toolbar}<div aria-busy="true"><span className="sr-only">Memuat kalender…</span><Skeleton className="h-[480px] rounded-lg" /></div></>;
  if (displayView === "error")
    return <>{header}<ScheduleViewLinks current="kalender" />{toolbar}<ErrorState title="Kalender belum dapat dimuat" onRetry={refresh}>{demoMode ? undefined : "Data kalender dari akun Anda belum tersedia. Periksa koneksi lalu coba lagi."}</ErrorState></>;

  const evButton = (e: CalendarEvent, cls: string, style?: CSSProperties) => (
    <button
      key={e.id} type="button" style={style} onClick={() => setOpen(e)}
      aria-label={`${e.title}, ${kindMeta[e.kind].label}, ${longDate(e.startsAt)} pukul ${time(e.startsAt)}${e.endsAt ? ` sampai ${time(e.endsAt)}` : ""}`}
      className={`overflow-hidden rounded-md border-l-4 px-2 py-1 text-left text-caption text-ink hover:brightness-95 ${kindMeta[e.kind].bar} ${cls}`}
    >
      <span className="block truncate font-semibold">{e.title}</span>
      <span className="block truncate tabular text-muted">{time(e.startsAt)}{e.endsAt && `–${time(e.endsAt)}`}</span>
    </button>
  );

  let body;
  if (weekEvents.length === 0)
    body = (
      <Card>
        <EmptyState icon={<CalendarX2 />} title="Tidak ada jadwal di minggu ini" action={<Button variant="secondary" onClick={() => goWeek(0)}>Kembali ke minggu ini</Button>}>
          {demoMode ? "Data contoh tidak memuat kuliah, praktikum atau tenggat" : "Tidak ada kuliah, praktikum atau tenggat"} pada {rangeLabel(days[0], days[6])}.
        </EmptyState>
      </Card>
    );
  else if (shown.length === 0)
    body = (
      <Card>
        <EmptyState icon={<FilterX />} title="Tidak ada acara yang cocok dengan filter" action={<Button variant="secondary" onClick={resetFilters}>Atur ulang filter</Button>}>
          Minggu ini punya {weekEvents.length} acara, tetapi tidak ada yang cocok dengan kelas atau jenis acara yang dipilih.
        </EmptyState>
      </Card>
    );
  else if (mode === "minggu")
    body = (
      <div className="max-w-full overflow-x-auto overscroll-x-contain rounded-lg border border-line bg-surface" tabIndex={0} aria-label="Kalender mingguan, geser ke samping untuk melihat semua hari">
        <div className="grid min-w-[760px] grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          <div className="border-b border-line" />
          {days.map((d) => {
            const today = sameDay(d, now);
            return (
              <div key={+d} className={`border-b border-l border-line px-2 py-2 text-center ${today ? "bg-green-soft" : ""}`}>
                <p className={`text-caption ${today ? "font-bold text-primary" : "text-muted"}`}>{weekday(d)}</p>
                <p className={`text-h3 font-bold tabular ${today ? "text-primary" : ""}`}>{dayNum(d)}</p>
                {today && <p className="text-caption font-semibold text-primary">Hari ini</p>}
              </div>
            );
          })}
          <div className="flex items-start justify-end border-b border-line px-1.5 py-2 text-caption text-muted">Tenggat</div>
          {days.map((d) => (
            <div key={+d} className={`flex min-h-12 flex-col gap-1 border-b border-l border-line p-1 ${sameDay(d, now) ? "bg-green-soft/50" : ""}`}>
              {onDay(d).filter((e) => e.kind === "tugas").map((e) => evButton(e, "min-h-11 w-full"))}
            </div>
          ))}
          <div className="relative" style={{ height: (END - START) * HOUR }}>
            {Array.from({ length: END - START }, (_, i) => (
              <span key={i} className="absolute right-1.5 -translate-y-1/2 text-caption text-muted tabular" style={{ top: i * HOUR }} aria-hidden>
                {i === 0 ? "" : `${String(START + i).padStart(2, "0")}.00`}
              </span>
            ))}
          </div>
          {days.map((d) => {
            const list = onDay(d).filter((e) => e.kind !== "tugas");
            const { lane, n } = lanes(list);
            const today = sameDay(d, now);
            const nowTop = (hoursOf(now) - START) * HOUR;
            return (
              <div key={+d} className={`relative border-l border-line ${today ? "bg-green-soft/40" : ""}`} style={{ height: (END - START) * HOUR }}>
                {Array.from({ length: END - START }, (_, i) => <div key={i} aria-hidden className="absolute inset-x-0 border-t border-line/70" style={{ top: i * HOUR }} />)}
                {list.map((e) => {
                  const s = Math.max(START, hoursOf(e.startsAt)), en = Math.min(END, e.endsAt ? hoursOf(e.endsAt) : s + 1);
                  const l = lane.get(e.id)!;
                  return evButton(e, "absolute", { top: (s - START) * HOUR + 1, height: Math.max(44, (en - s) * HOUR - 2), left: `calc(${(l / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)` });
                })}
                {today && (
                  <div aria-hidden className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-danger" style={{ top: nowTop }}>
                    <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-danger" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  else {
    const list = onDay(selected);
    body = (
      <div className="max-w-[760px]">
        <ul className="mb-4 grid grid-cols-7 gap-1" aria-label="Pilih hari">
          {days.map((d, i) => {
            const sel = sameDay(d, selected), today = sameDay(d, now), n = onDay(d).length;
            return (
              <li key={+d}>
                <button
                  ref={(el) => { stripRefs.current[i] = el; }}
                  type="button" aria-pressed={sel} tabIndex={sel ? 0 : -1}
                  onClick={() => setSelected(d)} onKeyDown={(e) => stripKey(e, i)}
                  aria-label={`${longDate(d)}${today ? ", hari ini" : ""}, ${n} acara`}
                  className={`flex min-h-16 w-full flex-col items-center justify-center rounded-md text-caption ${sel ? "bg-primary text-on-primary" : today ? "bg-green-soft text-primary" : "bg-surface hover:bg-subtle"}`}
                >
                  <span aria-hidden>{weekday(d)}</span>
                  <span aria-hidden className="text-h3 font-bold tabular">{dayNum(d)}</span>
                  <span aria-hidden className={`size-1.5 rounded-full ${n ? (sel ? "bg-white" : "bg-primary") : "bg-transparent"}`} />
                </button>
              </li>
            );
          })}
        </ul>
        <h3 className="mb-2 text-label font-semibold text-muted" aria-live="polite">{longDate(selected)}</h3>
        {list.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-label text-muted">Tidak ada acara di hari ini. Pilih hari lain di atas.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {list.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => setOpen(e)} className="flex w-full gap-4 rounded-lg border border-line bg-surface p-4 text-left hover:bg-subtle/50">
                  <span className="w-14 shrink-0 text-label tabular"><span className="block font-bold">{time(e.startsAt)}</span>{e.endsAt && <span className="block text-muted">{time(e.endsAt)}</span>}</span>
                  <span className="min-w-0 flex-1 border-l border-line pl-4">
                    <span className="block font-semibold [overflow-wrap:anywhere]">{e.title}</span>
                    <span className="block text-label text-muted">{e.courseCode ?? courseById.get(e.courseId)?.code}{e.room ? ` · ${e.room}` : ""}</span>
                    <span className="mt-2 flex flex-wrap gap-1.5"><KindBadge kind={e.kind} />{e.kind !== "tugas" && <StatusBadge status={eventStatus(e, now, weekEvents)} />}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const c = open && (courseById.get(open.courseId) ?? (open.kind !== "tugas"
    ? { id: open.courseId, code: open.courseCode ?? open.courseId, title: open.title }
    : undefined));
  return (
    <>
      {header}
      <ScheduleViewLinks current="kalender" />
      {toolbar}
      {demoMode && displayView === "stale" && <div className="mb-4"><SyncNote stale onRefresh={refresh} refreshing={refreshing} /></div>}
      <div className="min-w-0">{body}</div>

      <div className="mt-4 flex flex-col gap-3 text-caption text-muted md:flex-row md:flex-wrap md:items-center md:justify-between">
        <ul aria-label="Keterangan" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {KINDS.map((k) => {
            const m = kindMeta[k];
            return <li key={k} className="flex items-center gap-1.5"><span aria-hidden className={`h-4 w-3 rounded-sm border-l-4 ${m.bar}`} /><m.icon aria-hidden className="size-4" />{m.label}</li>;
          })}
          {mode === "minggu" && <li className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 bg-danger" />Waktu sekarang ({time(now)})</li>}
        </ul>
        <p className="flex flex-wrap items-center gap-1.5">Sumber: {[...new Set(weekEvents.map((e) => e.source))].map((s) => <SourceChip key={s} source={s} />)}</p>
      </div>
      {demoMode && displayView !== "stale" && <div className="mt-3"><SyncNote onRefresh={refresh} refreshing={refreshing} /></div>}
      {!demoMode && <div className="mt-3 flex justify-end"><Button variant="tertiary" size="sm" onClick={refresh}>Perbarui kalender</Button></div>}

      <Dialog
        open={!!open} onClose={() => setOpen(null)} variant="sheet" size="sm"
        title={open?.title ?? ""}
        footer={demoMode && open && (
          open.kind === "tugas" && open.taskId
            ? <ButtonLink to={`/app/tugas/${open.taskId}`}>Buka tugas</ButtonLink>
            : <ButtonLink to={`/app/kelas/${open.courseId}`}>Buka kelas</ButtonLink>
        )}
      >
        {open && (
          <>
            <div className="flex flex-wrap gap-1.5"><KindBadge kind={open.kind} />{open.kind !== "tugas" && <StatusBadge status={eventStatus(open)} />}<SourceChip source={open.source} /></div>
            <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-label">
              <dt className="text-muted">Tanggal</dt><dd>{longDate(open.startsAt)}</dd>
              <dt className="text-muted">{open.kind === "tugas" ? "Tenggat" : "Waktu"}</dt>
              <dd className="tabular">{time(open.startsAt)}{open.endsAt && `–${time(open.endsAt)}`} WIB</dd>
              {c && <><dt className="text-muted">Kelas</dt><dd className="[overflow-wrap:anywhere]">{c.code} · {c.title}</dd></>}
              {open.room && <><dt className="text-muted">Ruang</dt><dd className="flex items-center gap-1"><MapPin aria-hidden className="size-4" />{open.room}</dd></>}
            </dl>
          </>
        )}
      </Dialog>
    </>
  );
}
