// H01 Beranda (WIREFRAME §3): today's schedule and nearest tasks above the fold; shortcuts, classes,
// MyAcademic and news below (mobile) or in the side column (desktop).
import { Link } from "@/lib/router";
import {
  CalendarDays, CalendarRange, CalendarX2, ChevronRight, ClipboardCheck, ClipboardList, Clock, FileSignature, FileText,
  GraduationCap, IdCard, LayoutGrid, MapPin, MessagesSquare, Newspaper, QrCode, ScrollText, Wallet, type LucideIcon,
} from "lucide-react";
import { useDemo, useViewState } from "../../lib/demo";
import { academicModules, attendanceWindows, courseById, courses, events, news, terms } from "../../lib/fixtures";
import { useTasks, type StoredTask } from "../../components/tasks/taskStore";
import { useOwnedTasks } from "../../components/tasks/useOwnedTasks";
import { DEMO_NOW, greeting, longDate, relative, sameDay, shortDate, time } from "../../lib/format";
import { Badge, Card, DemoTag, EmptyState, ErrorState, SectionHeader, Skeleton, SyncNote } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { useState } from "react";

const moduleIcons: Record<string, LucideIcon> = { QrCode, IdCard, Wallet, ClipboardList, FileText, GraduationCap, MessagesSquare, CalendarRange };

const shortcuts = [
  { to: "/app/absensi", label: "Absensi", icon: ClipboardCheck },
  { to: "/app/rps", label: "RPS", icon: ScrollText },
  { to: "/app/kontrak-kuliah", label: "Kontrak", icon: FileSignature },
  { to: "/app/kalender", label: "Kalender", icon: CalendarDays },
];

function TodayHero({ empty }: { empty: boolean }) {
  const today = empty ? [] : events.filter((e) => e.kind !== "tugas" && sameDay(e.startsAt, DEMO_NOW)).sort((a, b) => +a.startsAt - +b.startsAt);
  const current = today.find((e) => e.startsAt <= DEMO_NOW && (e.endsAt ?? e.startsAt) > DEMO_NOW);
  const next = today.find((e) => e.startsAt > DEMO_NOW);
  const focus = current ?? next;
  const win = current && attendanceWindows.find((w) => w.eventId === current.id && w.context === "student" && w.openAt <= DEMO_NOW && w.closeAt > DEMO_NOW);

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
              <span>{courseById(focus.courseId)?.code}</span>
            </p>
            {win ? (
              <p className="mt-4 rounded-md bg-white/10 px-3 py-2 text-label">
                <b className="text-yellow">Absensi dibuka</b> sampai {time(win.closeAt)} WIB ({relative(win.closeAt)}). Simulasi, tidak tercatat di sistem kampus.
              </p>
            ) : next && current ? null : null}
            <div className="mt-5 flex flex-wrap gap-2">
              {win && <ButtonLink to="/app/absensi" variant="on-forest" icon={<ClipboardCheck aria-hidden className="size-5" />}>Buka absensi</ButtonLink>}
              <ButtonLink to="/app/jadwal" variant={win ? "on-forest-outline" : "on-forest"}>Lihat jadwal</ButtonLink>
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

function TaskRow({ t, now = DEMO_NOW, courseLabel }: { t: StoredTask; now?: Date; courseLabel?: string | null }) {
  const c = courseById(t.courseId);
  const soon = t.dueAt && +t.dueAt - +now < 48 * 3_600_000;
  return (
    <li>
      <Link to={`/app/tugas/${t.id}`} className="flex min-h-[72px] items-center gap-3 rounded-md px-3 py-3 hover:bg-subtle">
        <span aria-hidden className={`flex size-10 shrink-0 items-center justify-center rounded-md ${soon ? "bg-yellow-soft text-yellow-ink" : "bg-green-soft text-primary"}`}>
          <FileText className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-label font-semibold">{t.title}</span>
          <span className="block truncate text-caption text-muted">{courseLabel === undefined ? c?.title : courseLabel}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1 text-right">
          {t.dueAt ? <span className="text-caption text-muted tabular">{shortDate(t.dueAt)}, {time(t.dueAt)}</span> : <span className="text-caption text-muted">Tanpa tenggat</span>}
          {soon && t.dueAt && <Badge tone="warning" icon={<Clock aria-hidden className="size-3.5" />}>{relative(t.dueAt)}</Badge>}
        </span>
      </Link>
    </li>
  );
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <span className="sr-only" aria-live="polite">Memuat beranda…</span>
      <div className="space-y-6">
        <Skeleton className="h-[232px] rounded-xl" />
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[72px] rounded-lg" />)}</div>
      </div>
      <div className="space-y-6">
        <Skeleton className="h-24 rounded-lg" />
        <Skeleton className="h-48 rounded-lg" />
      </div>
    </div>
  );
}

export default function Home() {
  const { user, online, markSynced, toast, demoMode } = useDemo();
  const view = useViewState();
  const [refreshing, setRefreshing] = useState(false);
  const allTasks = useTasks();
  const owned = useOwnedTasks();
  const taskNow = demoMode ? DEMO_NOW : new Date();
  const tasks = demoMode ? allTasks : owned.tasks;
  const term = terms.find((t) => t.active)!;
  const empty = view === "empty";
  const open = (demoMode && empty ? [] : tasks)
    .filter((t) => t.status === "assigned" && t.dueAt && t.dueAt > taskNow)
    .sort((a, b) => +a.dueAt! - +b.dueAt!)
    .slice(0, 3);
  const myClasses = courses.filter((c) => !c.archived && c.termId === term.id);
  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => { setRefreshing(false); markSynced(); toast("Beranda diperbarui (data contoh).", "success"); }, 900);
  };

  const header = (
    <header className="mb-6">
      <h1 className="text-h1 font-bold md:text-[30px] md:leading-[38px]">{greeting()}, {user?.displayName.split(" ")[0]}</h1>
      <p className="mt-1 text-body text-muted">{longDate(DEMO_NOW)} · Semester {term.label}</p>
    </header>
  );

  if (view === "loading") return <>{header}<HomeSkeleton /></>;
  if (view === "error") return <>{header}<Card><ErrorState title="Beranda belum dapat dimuat" onRetry={refresh} /></Card></>;

  return (
    <>
      {header}
      {view === "stale" && <div className="mb-4"><SyncNote stale onRefresh={refresh} refreshing={refreshing} /></div>}
      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
        {/* Main column */}
        <div className="flex min-w-0 flex-col gap-8">
          <TodayHero empty={empty} />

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
              {!demoMode && owned.status === "loading" ? (
                <Skeleton className="m-3 h-16 rounded-lg" />
              ) : !demoMode && owned.status === "error" ? (
                <ErrorState title={owned.error || "Tugas belum dapat dimuat"} onRetry={owned.refresh} />
              ) : open.length ? (
                <ul className="divide-y divide-line p-1">{open.map((t) => {
                  const course = owned.classes.find((item) => item.courseId === t.courseId);
                  return <TaskRow key={t.id} t={t} now={taskNow} courseLabel={demoMode ? undefined : course?.title ?? null} />;
                })}</ul>
              ) : (
                <EmptyState icon={<ClipboardList />} title="Tidak ada tugas mendatang" action={<ButtonLink to="/app/tugas" variant="secondary">Buka daftar tugas</ButtonLink>}>
                  Tugas baru dari dosen akan muncul di sini beserta tenggatnya.
                </EmptyState>
              )}
            </Card>
          </section>

          <section aria-labelledby="classes-h">
            <SectionHeader id="classes-h" title="Kelas saya" count={myClasses.length} action={{ label: "Semua kelas", to: "/app/kelas" }} />
            <ul className="grid gap-3 sm:grid-cols-2">
              {myClasses.map((c) => {
                const nextEv = events.filter((e) => e.courseId === c.id && e.kind !== "tugas" && e.startsAt > DEMO_NOW).sort((a, b) => +a.startsAt - +b.startsAt)[0];
                return (
                  <li key={c.id}>
                    <Link to={`/app/kelas/${c.id}`} className="group flex h-full flex-col rounded-lg border border-line bg-surface p-4 transition-[border-color,transform] duration-[180ms] hover:-translate-y-0.5 hover:border-control">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-caption font-bold text-muted">{c.code} · Kelas {c.section}</span>
                        <Badge tone={c.kind === "akademik" ? "success" : "info"}>{c.kind === "akademik" ? "Akademik" : "Umum"}</Badge>
                      </span>
                      <span className="mt-1.5 text-body font-bold">{c.title}</span>
                      <span className="mt-auto pt-3 text-caption text-muted">
                        {nextEv ? <>Berikutnya {shortDate(nextEv.startsAt)}, <span className="tabular">{time(nextEv.startsAt)}</span></> : "Belum ada jadwal minggu ini"}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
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
            <ul className="grid grid-cols-4 gap-x-2 gap-y-3 lg:grid-cols-4">
              {academicModules.slice(0, 8).map((m) => {
                const Icon = moduleIcons[m.icon] ?? LayoutGrid;
                return (
                  <li key={m.slug}>
                    <Link to={`/app/akademik/${m.slug}`} className="flex flex-col items-center gap-1.5 rounded-lg py-1.5 text-center text-caption font-medium hover:bg-subtle">
                      <span aria-hidden className="flex size-11 items-center justify-center rounded-md bg-green-soft text-primary"><Icon className="size-5" /></span>
                      <span className="line-clamp-2 [overflow-wrap:anywhere]">{m.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="news-h">
            <SectionHeader id="news-h" title="Berita" action={{ label: "Lihat semua", to: "/app/berita" }} />
            <Card className="p-4">
              <h3 className="text-label font-bold">Berita kampus</h3>
              <p className="mt-1 flex items-center gap-2 text-label text-muted"><Newspaper aria-hidden className="size-4" />Belum ada berita kampus.</p>
              <h3 className="mt-4 flex items-center gap-2 text-label font-bold">Kabar pendidikan <DemoTag /></h3>
              <ul className="mt-1 divide-y divide-line">
                {news.slice(0, 2).map((n) => (
                  <li key={n.id}>
                    <Link to={`/app/berita/${n.id}`} className="flex min-h-14 items-center gap-2 py-2 text-label hover:underline">
                      <span className="min-w-0 flex-1 font-semibold">{n.title}</span>
                      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </section>

          {empty && (
            <Card className="p-2">
              <EmptyState icon={<CalendarX2 />} title="Belum ada data semester ini">Saat sumber data tersedia, jadwal dan tugas akan muncul otomatis.</EmptyState>
            </Card>
          )}
          {view !== "stale" && <SyncNote onRefresh={refresh} refreshing={refreshing} />}
          {!online && <p className="sr-only">Mode offline: menampilkan data contoh terakhir.</p>}
        </aside>
      </div>
    </>
  );
}
