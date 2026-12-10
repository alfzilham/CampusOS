// Beranda: today's schedule and nearest tasks above the fold; shortcuts, classes,
// MyAcademic and news below (mobile) or in the side column (desktop).
import { Link } from "@/lib/router";
import {
  CalendarDays, ClipboardCheck, ClipboardList, Clock, FileSignature, FileText,
  GraduationCap, MapPin, Newspaper, ScrollText,
} from "lucide-react";
import { useDemo } from "../../lib/demo";
import type { StoredTask } from "../../lib/types";
import { MODULE_REDIRECTS } from "../../lib/academic";
import { useApi } from "../../lib/staff-api";
import { ApiRequestError, apiGetAllPages } from "../../lib/api";
import { fetchOwnedClasses, fetchOwnedTerms, type ApiClassRecord, type ApiClassTerm } from "../../lib/classes-data";
import { fetchOwnedTasks } from "../../lib/tasks-data";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { greeting, longDate, relative, sameDay, shortDate, time } from "../../lib/format";
import { Badge, Card, EmptyState, ErrorState, SectionHeader, Skeleton } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { useEffect, useState } from "react";

interface NewsSummary { id: string; slug: string; title: string }

const shortcuts = [
  { to: "/app/absensi", label: "Absensi", icon: ClipboardCheck },
  { to: "/app/rps", label: "RPS", icon: ScrollText },
  { to: "/app/kontrak-kuliah", label: "Kontrak", icon: FileSignature },
  { to: "/app/kalender", label: "Kalender", icon: CalendarDays },
];

interface HomeEvent {
  id?: string;
  title: string;
  courseCode: string;
  startsAt: Date;
  endsAt: Date | null;
  room: string | null;
}

function TodayHero({ classes, now, loading, error, onRetry }: {
  classes: ApiClassRecord[];
  now: Date;
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (loading) return <Skeleton className="h-[232px] rounded-xl" />;
  if (error) return <Card><ErrorState title="Jadwal belum dapat dimuat" onRetry={onRetry}>{error}</ErrorState></Card>;
  const today: HomeEvent[] = classes.flatMap((course) => course.events.map((event) => ({
      title: course.title,
      courseCode: course.code,
      startsAt: new Date(event.startsAt),
      endsAt: event.endsAt ? new Date(event.endsAt) : null,
      room: event.room,
    }))).filter((event) => sameDay(event.startsAt, now))
      .sort((a, b) => +a.startsAt - +b.startsAt);
  const current = today.find((e) => e.startsAt <= now && (e.endsAt ?? e.startsAt) > now);
  const next = today.find((e) => e.startsAt > now);
  const focus = current ?? next;

  return (
    <section aria-labelledby="hero-h" className="on-forest relative overflow-hidden rounded-xl bg-forest p-5 text-white md:p-6">
      {/* Notebook margin line + ruled lines: quiet academic motif, decorative only. */}
      <svg aria-hidden className="pointer-events-none absolute inset-y-0 right-0 h-full w-40 opacity-[.12]" viewBox="0 0 160 200" preserveAspectRatio="none">
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1="0" x2="160" y1={20 + i * 22} y2={20 + i * 22} stroke="#fff" strokeWidth="1" />)}
        <line x1="36" x2="36" y1="0" y2="200" stroke="#F9B411" strokeWidth="2" />
      </svg>
      <div className="relative">
        <p className="flex items-center gap-2 text-label font-semibold text-on-forest-muted">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow px-2.5 py-0.5 text-caption font-bold text-forest">Hari ini</span>
          {focus ? (current ? "Sedang berlangsung" : "Jadwal berikutnya") : "Jadwal"}
        </p>
        {focus ? (
          <>
            <h2 id="hero-h" className="mt-3 text-[24px] leading-[30px] font-bold md:text-[28px] md:leading-[36px]">{focus.title}</h2>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-on-forest-muted">
              <span className="inline-flex items-center gap-1.5 tabular"><Clock aria-hidden className="size-4" />{time(focus.startsAt)}–{focus.endsAt ? time(focus.endsAt) : ""} WIB</span>
              {focus.room && <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="size-4" />{focus.room}</span>}
              <span>{focus.courseCode}</span>
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink to="/app/jadwal" variant="on-forest">Lihat jadwal</ButtonLink>
              <ButtonLink to="/app/absensi" variant="on-forest-outline" icon={<ClipboardCheck aria-hidden className="size-5" />}>Absensi</ButtonLink>
            </div>
            {current && next && (
              <p className="mt-4 border-t border-white/15 pt-3 text-label text-on-forest-muted">
                Berikutnya: <span className="font-semibold text-white">{next.title}</span>, <span className="tabular">{time(next.startsAt)}</span>{next.room ? ` · ${next.room}` : ""}
              </p>
            )}
          </>
        ) : (
          <>
            <h2 id="hero-h" className="mt-3 text-[24px] leading-[30px] font-bold">Tidak ada kelas hari ini</h2>
            <p className="mt-1.5 text-body text-on-forest-muted">Gunakan waktu luang untuk menyelesaikan tugas terdekat.</p>
            <div className="mt-5"><ButtonLink to="/app/kalender" variant="on-forest">Lihat kalender</ButtonLink></div>
          </>
        )}
      </div>
    </section>
  );
}

function TaskRow({ t, now, courseLabel }: { t: StoredTask; now: Date; courseLabel: string | null }) {
  const soon = t.dueAt && +t.dueAt - +now < 48 * 3_600_000;
  return (
    <li>
      <Link to={`/app/tugas/${t.id}`} className="flex min-h-[72px] items-center gap-3 rounded-md px-3 py-3 hover:bg-subtle">
        <span aria-hidden className={`flex size-10 shrink-0 items-center justify-center rounded-md ${soon ? "bg-yellow-soft text-yellow-ink" : "bg-green-soft text-primary"}`}>
          <FileText className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-label font-semibold">{t.title}</span>
          <span className="block truncate text-caption text-muted">{courseLabel}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1 text-right">
          {t.dueAt ? <span className="text-caption text-muted tabular">{shortDate(t.dueAt)}, {time(t.dueAt)}</span> : <span className="text-caption text-muted">Tanpa tenggat</span>}
          {soon && t.dueAt && <Badge tone="warning" icon={<Clock aria-hidden className="size-3.5" />}>{relative(t.dueAt)}</Badge>}
        </span>
      </Link>
    </li>
  );
}

interface HomeSnapshot {
  key: string;
  tasksStatus: "ready" | "error";
  classesStatus: "ready" | "error";
  termsStatus: "ready" | "error";
  modulesStatus: "ready" | "error";
  taskError: string;
  tasks: StoredTask[];
  classes: ApiClassRecord[];
  terms: ApiClassTerm[];
  modules: { slug: string; title: string; description: string; icon: string }[];
}

const emptyHomeSnapshot: HomeSnapshot = {
  key: "",
  tasksStatus: "error",
  classesStatus: "error",
  termsStatus: "error",
  modulesStatus: "error",
  taskError: "",
  tasks: [],
  classes: [],
  terms: [],
  modules: [],
};

function homeApiError(error: unknown) {
  if (error instanceof ApiRequestError && error.status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  if (error instanceof ApiRequestError && error.status === 403) return "Akun Anda tidak memiliki izin untuk membaca data beranda.";
  return "Data beranda belum dapat dimuat. Coba lagi.";
}

function useOwnedHome() {
  const { demoMode, authReady, user } = useDemo();
  const [version, setVersion] = useState(0);
  const [remote, setRemote] = useState<HomeSnapshot>(emptyHomeSnapshot);
  const userId = user?.id;
  const key = `${userId ?? ""}:${version}`;

  useEffect(() => {
    if (demoMode || !authReady || !userId) return;
    const controller = new AbortController();
    void Promise.allSettled([
      fetchOwnedTasks(controller.signal),
      fetchOwnedClasses(false, controller.signal),
      fetchOwnedTerms(controller.signal),
      apiGetAllPages<{ slug: string; title: string; description: string; icon: string }>(
        "/api/v1/academic/modules",
        new URLSearchParams(),
        controller.signal,
      ),
    ]).then(([tasksResult, classesResult, termsResult, modulesResult]) => {
      if (controller.signal.aborted) return;
      setRemote({
        key,
        tasksStatus: tasksResult.status === "fulfilled" ? "ready" : "error",
        classesStatus: classesResult.status === "fulfilled" ? "ready" : "error",
        termsStatus: termsResult.status === "fulfilled" ? "ready" : "error",
        modulesStatus: modulesResult.status === "fulfilled" ? "ready" : "error",
        taskError: tasksResult.status === "rejected" ? homeApiError(tasksResult.reason) : "",
        tasks: tasksResult.status === "fulfilled" ? tasksResult.value : [],
        classes: classesResult.status === "fulfilled" ? classesResult.value : [],
        terms: termsResult.status === "fulfilled" ? termsResult.value : [],
        modules: modulesResult.status === "fulfilled" ? modulesResult.value : [],
      });
    });
    return () => controller.abort();
  }, [authReady, demoMode, key, userId]);

  const current = remote.key === key;
  const status = (value: "ready" | "error") => demoMode ? "idle" as const
    : !authReady || (userId && !current) ? "loading" as const
      : !userId ? "error" as const : value;
  return {
    tasks: current ? remote.tasks : [],
    classes: current ? remote.classes : [],
    terms: current ? remote.terms : [],
    modules: current ? remote.modules : [],
    tasksStatus: status(remote.tasksStatus),
    classesStatus: status(remote.classesStatus),
    termsStatus: status(remote.termsStatus),
    modulesStatus: status(remote.modulesStatus),
    taskError: !userId && authReady ? "Sesi Anda berakhir. Silakan masuk kembali." : current ? remote.taskError : "",
    refresh: () => setVersion((value) => value + 1),
  };
}

export default function Home() {
  const { user } = useDemo();
  const owned = useOwnedHome();
  const news = useApi<NewsSummary[]>("/api/v1/news?limit=3");
  const taskNow = new Date();
  const activeTerm = owned.terms.find((item) => item.active);
  const open = owned.tasks
    .filter((t) => t.status === "assigned" && t.dueAt && t.dueAt > taskNow)
    .sort((a, b) => +a.dueAt! - +b.dueAt!)
    .slice(0, 3);
  const termClasses = owned.classes.filter((course) => !course.archived && activeTerm && course.termId === activeTerm.id);
  const myClasses = termClasses.map((course) => ({
    id: course.id, code: course.code, title: course.title, section: course.section,
    nextEvent: course.events.map((event) => new Date(event.startsAt)).filter((startsAt) => startsAt > taskNow).sort((x, y) => +x - +y)[0] ?? null,
  }));
  const refresh = () => owned.refresh();

  const header = (
    <header className="mb-6">
      <h1 className="text-h1 font-bold md:text-[30px] md:leading-[38px]">{greeting(taskNow)}, {user?.displayName.split(" ")[0]}</h1>
      <p className="mt-1 text-body text-muted">{longDate(taskNow)} · {owned.termsStatus === "loading" ? "Memuat semester…" : activeTerm ? `Semester ${activeTerm.label}` : "Semester belum tersedia"}</p>
    </header>
  );

  return (
    <>
      {header}
      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-8">
          <TodayHero
            classes={termClasses}
            now={taskNow}
            loading={owned.classesStatus === "loading" || owned.termsStatus === "loading"}
            error={owned.classesStatus === "error" || owned.termsStatus === "error" ? "Jadwal atau semester belum dapat dimuat. Coba lagi." : ""}
            onRetry={refresh}
          />

          <nav aria-label="Pintasan akademik" className="lg:hidden">
            <ul className="grid grid-cols-4 gap-2">
              {shortcuts.map((s) => (
                <li key={s.to}>
                  <Link to={s.to} className="flex flex-col items-center gap-1.5 rounded-lg py-2 text-caption font-semibold hover:bg-subtle">
                    <span aria-hidden className="flex size-12 items-center justify-center rounded-lg border border-line bg-surface text-primary"><s.icon className="size-[22px]" /></span>
                    {s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="tasks-h">
            <SectionHeader id="tasks-h" title="Tugas terdekat" action={{ label: "Lihat semua", to: "/app/tugas" }} />
            <Card>
              {owned.tasksStatus === "loading" ? (
                <Skeleton className="m-3 h-16 rounded-lg" />
              ) : owned.tasksStatus === "error" ? (
                <ErrorState title={owned.taskError || "Tugas belum dapat dimuat"} onRetry={refresh} />
              ) : open.length ? (
                <ul className="divide-y divide-line p-1">{open.map((t) => {
                  const course = owned.classes.find((item) => item.courseId === t.courseId);
                  return <TaskRow key={t.id} t={t} now={taskNow} courseLabel={course?.title ?? null} />;
                })}</ul>
              ) : (
                <EmptyState icon={<ClipboardList />} title="Tidak ada tugas mendatang" action={<ButtonLink to="/app/tugas" variant="secondary">Buka daftar tugas</ButtonLink>}>
                  Tugas baru dari dosen akan muncul di sini beserta tenggatnya.
                </EmptyState>
              )}
            </Card>
          </section>

          <section aria-labelledby="classes-h">
            <SectionHeader id="classes-h" title="Kelas saya" count={owned.classesStatus === "ready" && owned.termsStatus === "ready" ? myClasses.length : undefined} action={{ label: "Semua kelas", to: "/app/kelas" }} />
            {owned.classesStatus === "loading" || owned.termsStatus === "loading" ? (
              <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-28 rounded-lg" /><Skeleton className="h-28 rounded-lg" /></div>
            ) : owned.classesStatus === "error" || owned.termsStatus === "error" ? (
              <Card><ErrorState title="Kelas belum dapat dimuat" onRetry={refresh} /></Card>
            ) : myClasses.length ? (
              <ul className="grid gap-3 sm:grid-cols-2">
              {myClasses.map((c) => {
                const nextEv = c.nextEvent;
                return (
                  <li key={c.id}>
                    <Link to={`/app/kelas/${c.id}`} className="group flex h-full flex-col rounded-lg border border-line bg-surface p-4 transition-[border-color,transform] duration-[180ms] hover:-translate-y-0.5 hover:border-control">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-caption font-bold text-muted">{c.code} · Kelas {c.section}</span>
                        <Badge tone="success">Kelas</Badge>
                      </span>
                      <span className="mt-1.5 text-body font-bold">{c.title}</span>
                      <span className="mt-auto pt-3 text-caption text-muted">
                        {nextEv ? <>Berikutnya {shortDate(nextEv)}, <span className="tabular">{time(nextEv)}</span></> : "Belum ada jadwal berikutnya"}
                      </span>
                    </Link>
                  </li>
                );
              })}
              </ul>
            ) : (
              <Card><EmptyState icon={<GraduationCap />} title="Belum ada kelas di semester aktif">Kelas akun Anda akan muncul di sini saat tersedia pada semester berjalan.</EmptyState></Card>
            )}
          </section>
        </div>

        {/* Side column on desktop, continues the stack on mobile */}
        <aside aria-label="Akses akademik dan berita" className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="sc-h" className="hidden lg:block">
            <h2 id="sc-h" className="mb-3 text-h2 font-bold">Pintasan</h2>
            <ul className="grid grid-cols-2 gap-2">
              {shortcuts.map((s) => (
                <li key={s.to}>
                  <Link to={s.to} className="flex min-h-14 items-center gap-3 rounded-lg border border-line bg-surface px-3 text-label font-semibold hover:border-control">
                    <s.icon aria-hidden className="size-5 text-primary" />{s.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="ma-h">
            <SectionHeader id="ma-h" title="MyAcademic" action={{ label: "Lihat semua", to: "/app/akademik" }} />
            {owned.modulesStatus === "loading" ? <div className="grid grid-cols-4 gap-2"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div>
              : owned.modulesStatus === "error" ? <Card><ErrorState title="Katalog modul belum dapat dimuat" onRetry={refresh} /></Card>
              : <ul className="grid grid-cols-4 gap-x-2 gap-y-3 lg:grid-cols-4">
              {owned.modules.slice(0, 8).map((m) => {
                const Icon = moduleIcon(m.icon);
                return (
                  <li key={m.slug}>
                    <Link to={MODULE_REDIRECTS[m.slug] ?? `/app/akademik/${m.slug}`} className="flex flex-col items-center gap-1.5 rounded-lg py-1.5 text-center text-caption font-medium hover:bg-subtle">
                      <span aria-hidden className="flex size-11 items-center justify-center rounded-md bg-green-soft text-primary"><Icon className="size-5" /></span>
                      <span className="line-clamp-2 [overflow-wrap:anywhere]">{m.title}</span>
                    </Link>
                  </li>
                );
              })}
              </ul>}
          </section>

          <section aria-labelledby="news-h">
            <SectionHeader id="news-h" title="Berita" action={{ label: "Lihat semua", to: "/app/berita" }} />
            <Card className="p-4">
              {news.loading && !news.data ? <Skeleton className="h-16 rounded-md" /> : (news.data ?? []).length === 0 ? (
                <p className="flex items-center gap-2 text-label text-muted"><Newspaper aria-hidden className="size-4" />Belum ada berita.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {news.data!.map((n) => (
                    <li key={n.id}>
                      <Link to={`/app/berita/${n.slug}`} className="flex min-h-14 items-center gap-2 py-2 text-label hover:underline">
                        <span className="min-w-0 flex-1 font-semibold">{n.title}</span>
                        <span aria-hidden className="text-muted">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </aside>
      </div>
    </>
  );
}
