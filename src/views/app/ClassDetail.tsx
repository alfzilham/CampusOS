import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "@/lib/router";
import { ClipboardList, Construction, FileText, ListChecks, MessageCircle, RefreshCw, SearchX, UserRound } from "lucide-react";
import { Alert, Avatar, Badge, Card, DemoTag, EmptyState, ErrorState, PageHeader, SkeletonList, SyncNote, Tabs } from "../../components/ui/display";
import { Button, ButtonLink, IconButton } from "../../components/ui/Button";
import { SearchInput } from "../../components/ui/forms";
import { Dialog } from "../../components/ui/overlay";
import { AttendanceSummary, CourseNotFound, PresenceBadge, termLabel, useResetView } from "../../components/classes/classUi";
import { TaskRow } from "../../components/tasks/taskUi";
import { useTasks, type StoredTask } from "../../components/tasks/taskStore";
import { courseById, participants, sessionsFor, type Course } from "../../lib/fixtures";
import { useOwnedClass } from "../../components/classes/useOwnedClass";
import type { ApiClassRecord, ApiClassTask } from "../../lib/classes-data";
import { addDays, plainDate, time } from "../../lib/format";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";

type Tab = "sesi" | "asesmen" | "peserta" | "kelompok" | "info";
const TABS: Tab[] = ["sesi", "asesmen", "peserta", "kelompok", "info"];
/** Demo participants with an existing demo conversation. */
const chatFor: Record<string, string> = { p2: "ch1", p4: "ch2" };

export default function ClassDetail() {
  const { id } = useParams();
  const { online, toast, markSynced, demoMode } = useDemo();
  const demoCourse = demoMode ? courseById(id ?? "") : undefined;
  const owned = useOwnedClass(id ?? "", true);
  const course = demoMode ? demoCourse : owned.course;
  const view = useViewState();
  const resetView = useResetView();
  const [params, setParams] = useSearchParams();
  const demoTasks = useTasks().filter((t) => t.courseId === id);
  const tasks = demoMode ? demoTasks : owned.tasks;
  const mock = useMockAction();
  const [refreshing, setRefreshing] = useState(false);

  if (demoMode && !demoCourse) return <><PageHeader title="Kelas tidak ditemukan" /><CourseNotFound /></>;
  if (!demoMode && owned.status === "loading") return <><PageHeader title="Memuat kelas" /><SkeletonList rows={4} label="Memuat kelas" /></>;
  if (!demoMode && owned.status === "error") return <><PageHeader title="Detail kelas belum dapat dimuat" /><ErrorState title="Detail kelas belum dapat dimuat" onRetry={owned.refresh} /></>;
  if (!demoMode && owned.status === "missing") return <><PageHeader title="Kelas tidak ditemukan" /><EmptyState icon={<UserRound />} title="Kelas tidak ditemukan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke daftar kelas</ButtonLink>}>Kelas ini tidak tersedia untuk akun Anda.</EmptyState></>;
  if (!course) return null;

  const courseTermLabel = demoMode ? termLabel(course.termId) : (course as ApiClassRecord).termLabel;
  const instructor = "instructor" in course ? course.instructor : undefined;
  const method = "method" in course ? course.method : undefined;
  const header = (
    <PageHeader
      eyebrow={`${course.code} · Kelas ${course.section}`}
      title={course.title}
      description={[courseTermLabel, instructor, method].filter(Boolean).join(" · ")}
      actions={<Badge tone="neutral">{course.source}</Badge>}
    />
  );
  if (demoMode && view === "loading") return <>{header}<SkeletonList rows={4} label="Memuat kelas" /></>;
  if (demoMode && view === "error") return <>{header}<ErrorState title="Detail kelas belum dapat dimuat" onRetry={resetView} /></>;

  const q = params.get("tab") as Tab | null;
  const tab: Tab = q && TABS.includes(q) ? q : "sesi";
  const setTab = (t: Tab) => { params.set("tab", t); setParams(params, { replace: true }); };

  const refresh = async () => {
    if (!demoMode) { owned.refresh(); return; }
    setRefreshing(true);
    try { await mock(null); markSynced(); resetView(); toast("Kehadiran diperbarui (demo)", "success"); }
    catch { toast("Kehadiran belum dapat diperbarui. Coba lagi.", "error"); }
    finally { setRefreshing(false); }
  };

  const empty = demoMode && view === "empty";
  return (
    <>
      {header}
      {course.archived && (
        <div className="mb-5">
          <Alert tone="info" title="Diarsipkan">
            Kelas ini dari periode {courseTermLabel} dan hanya dapat dilihat. Ringkasan kehadiran tidak tersedia dari sumber untuk kelas arsip.
          </Alert>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
        <div className="min-w-0">
          {demoCourse?.attendance && (
            <div className="mb-6">
              <AttendanceSummary course={demoCourse} actions={<>
                <Button variant="on-forest-outline" size="sm" loading={refreshing} disabled={!online} icon={<RefreshCw aria-hidden className="size-4" />} onClick={refresh}>
                  {online ? "Perbarui" : "Perbarui (offline)"}
                </Button>
                <ButtonLink variant="on-forest" size="sm" to={`/app/kelas/${course.id}/presensi`} icon={<ListChecks aria-hidden className="size-4" />}>Lihat detail presensi</ButtonLink>
              </>} />
              <div className="mt-2"><SyncNote stale={view === "stale"} /></div>
            </div>
          )}
          <Tabs label="Bagian kelas" value={tab} onChange={setTab} tabs={[
            { value: "sesi", label: "Sesi" },
            { value: "asesmen", label: "Asesmen", count: empty ? 0 : tasks.length },
            { value: "peserta", label: "Peserta", ...(demoMode ? { count: empty ? 0 : participants.length } : {}) },
            { value: "kelompok", label: "Kelompok" },
            { value: "info", label: "Info" },
          ]}>
            {tab === "sesi" && (demoMode
              ? <Sessions course={demoCourse!} tasks={demoTasks} empty={empty} />
              : <ApiSessions course={owned.course!} />)}
            {tab === "asesmen" && (demoMode
              ? <Assessments tasks={empty ? [] : demoTasks} />
              : <ApiAssessments tasks={owned.tasks} />)}
            {tab === "peserta" && <Participants demoMode={demoMode} empty={empty} />}
            {tab === "kelompok" && <Placeholder />}
            {tab === "info" && <div className="flex flex-col gap-4"><Placeholder /><div className="lg:hidden"><Metadata course={course} termLabel={courseTermLabel} /></div></div>}
          </Tabs>
        </div>
        <aside className="hidden lg:block" aria-label="Informasi kelas"><div className="sticky top-24"><Metadata course={course} termLabel={courseTermLabel} /></div></aside>
      </div>
    </>
  );
}

function Metadata({ course, termLabel: currentTermLabel }: { course: Course | ApiClassRecord; termLabel: string }) {
  const instructor = "instructor" in course ? course.instructor : undefined;
  const method = "method" in course ? course.method : undefined;
  const room = "room" in course ? course.room : undefined;
  const rows: [string, string | undefined][] = [
    ["Kode", course.code], ["Kelas", course.section], ["Periode", currentTermLabel], ["SKS", String(course.sks)],
    ["Dosen", instructor], ["Metode", method], ["Ruang", room], ["Sumber", course.source],
  ];
  return (
    <Card className="p-4">
      <h2 className="text-h3 font-bold">Informasi kelas</h2>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-label">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>
        ))}
      </dl>
    </Card>
  );
}

function Placeholder() {
  return (
    <EmptyState icon={<Construction />} title="Konten tab belum tersedia dalam referensi">
      Bagian ini akan diisi setelah ada data dari sumber kelas. Prototipe tidak membuat isi yang belum terverifikasi.
    </EmptyState>
  );
}

function Sessions({ course, tasks, empty }: { course: Course; tasks: StoredTask[]; empty: boolean }) {
  const sessions = empty ? [] : sessionsFor(course.id);
  if (!sessions.length)
    return <EmptyState icon={<ListChecks />} title="Daftar sesi belum tersedia">{course.archived ? "Sumber tidak menyediakan daftar sesi untuk kelas arsip." : "Sesi kelas akan muncul setelah jadwal pertemuan tersedia."}</EmptyState>;
  return (
    <>
      <p className="mb-3 flex items-center gap-2 text-caption text-muted"><DemoTag /> Status kehadiran per sesi adalah simulasi.</p>
      <ol className="flex flex-col gap-2">
        {sessions.map((s) => {
          const related = tasks.filter((t) => t.postedAt >= s.date && t.postedAt < addDays(s.date, 7));
          return (
            <li key={s.no} className="rounded-lg border border-line bg-surface p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-label font-semibold">{s.topic}</p>
                  <p className="text-caption text-muted tabular">{plainDate(s.date)}</p>
                </div>
                <PresenceBadge state={s.state} />
              </div>
              {related.length > 0 && (
                <ul className="mt-2 flex flex-col gap-1">
                  {related.map((t) => (
                    <li key={t.id}>
                      <Link to={`/app/tugas/${t.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-label font-semibold text-primary hover:underline">
                        <FileText aria-hidden className="size-4 shrink-0" /><span className="[overflow-wrap:anywhere]">Tugas: {t.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function ApiSessions({ course }: { course: ApiClassRecord }) {
  if (!course.events.length) return <EmptyState icon={<ListChecks />} title="Jadwal kelas belum tersedia">Jadwal akan muncul setelah tersedia dari sumber akun Anda.</EmptyState>;
  return (
    <ol className="flex flex-col gap-2">
      {course.events.map((event, index) => (
        <li key={`${event.startsAt}-${index}`} className="rounded-lg border border-line bg-surface p-3">
          <p className="text-label font-semibold">{event.kind === "praktikum" ? "Praktikum" : "Kuliah"}</p>
          <p className="text-caption text-muted tabular">{plainDate(new Date(event.startsAt))} · {time(new Date(event.startsAt))} WIB{event.endsAt ? `–${time(new Date(event.endsAt))}` : ""}{event.room ? ` · ${event.room}` : ""}</p>
        </li>
      ))}
    </ol>
  );
}

function Assessments({ tasks }: { tasks: StoredTask[] }) {
  if (!tasks.length) return <EmptyState icon={<ClipboardList />} title="Belum ada tugas untuk kelas ini">Tugas dan kuis dari dosen akan muncul di sini. Prototipe tidak menampilkan nilai.</EmptyState>;
  return (
    <>
      <p className="mb-3 text-caption text-muted">Tugas terkait kelas ini. Nilai tidak ditampilkan karena belum ada sumbernya.</p>
      <ul className="flex flex-col gap-2">{tasks.map((t) => <li key={t.id}><TaskRow task={t} showCourse={false} /></li>)}</ul>
    </>
  );
}

function ApiAssessments({ tasks }: { tasks: ApiClassTask[] }) {
  if (!tasks.length) return <EmptyState icon={<ClipboardList />} title="Belum ada tugas untuk kelas ini">Tugas yang dimiliki akun Anda akan muncul di sini jika tersedia.</EmptyState>;
  const labels = { assigned: "Ditugaskan", "not-submitted": "Belum diserahkan", done: "Selesai" };
  return (
    <>
      <p className="mb-3 text-caption text-muted">Tugas baca saja dari akun Anda. Nilai dan lampiran belum tersedia dari API.</p>
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <article className="flex min-h-[72px] items-center gap-3 rounded-lg border border-line bg-surface p-3">
              <span className="min-w-0 flex-1"><span className="block text-label font-semibold">{task.title}</span><span className="block text-caption text-muted">{task.dueAt ? `${plainDate(new Date(task.dueAt))} · ${time(new Date(task.dueAt))} WIB` : "Tanpa tenggat"}</span></span>
              <Badge tone={task.status === "done" ? "success" : task.status === "not-submitted" ? "danger" : "neutral"}>{labels[task.status]}</Badge>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}

function Participants({ empty, demoMode }: { empty: boolean; demoMode: boolean }) {
  const [q, setQ] = useState("");
  const [explain, setExplain] = useState<string>();
  const navigate = useNavigate();
  if (!demoMode) return <EmptyState icon={<UserRound />} title="Daftar peserta belum tersedia">API kelas belum memiliki data roster. Data contoh tidak ditampilkan pada akun server.</EmptyState>;
  const all = empty ? [] : participants;
  const needle = q.trim().toLowerCase();
  const rows = all.filter((p) => p.name.toLowerCase().includes(needle) || p.idLabel.includes(needle));
  return (
    <section aria-labelledby="peserta-h">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 id="peserta-h" className="text-h3 font-bold">Daftar peserta <span className="tabular">({all.length})</span></h2>
        <DemoTag>Nama dan NIM contoh</DemoTag>
      </div>
      <SearchInput label="Cari nama atau NIM" value={q} onChange={setQ} className="mb-3 max-w-[480px]" />
      {all.length === 0 ? (
        <EmptyState icon={<UserRound />} title="Belum ada peserta">Daftar peserta akan muncul setelah sumber kelas menyediakannya.</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState icon={<SearchX />} title="Peserta tidak ditemukan" action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>}>
          Tidak ada nama atau NIM yang cocok dengan “{q}”.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface" aria-live="polite">
          {rows.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
              <Avatar initials={p.initials} />
              <div className="min-w-0 flex-1">
                <p className="text-label font-semibold [overflow-wrap:anywhere]">{p.name}{p.id === "p1" && <span className="font-normal text-muted"> (Anda)</span>}</p>
                <p className="text-caption text-muted tabular">NIM {p.idLabel} (demo)</p>
              </div>
              {p.id !== "p1" && (
                <IconButton label={`Kirim pesan ke ${p.name}`} onClick={() => (chatFor[p.id] ? navigate(`/app/obrolan/${chatFor[p.id]}`) : setExplain(p.name))}>
                  <MessageCircle aria-hidden className="size-5" />
                </IconButton>
              )}
            </li>
          ))}
        </ul>
      )}
      <Dialog open={!!explain} onClose={() => setExplain(undefined)} title="Obrolan belum tersedia" size="sm" footer={<>
        <Button variant="tertiary" onClick={() => setExplain(undefined)}>Tutup</Button>
        <ButtonLink to="/app/obrolan">Buka Obrolan</ButtonLink>
      </>}>
        <p className="text-body">Prototipe hanya memiliki percakapan contoh dengan dua peserta. Belum ada percakapan dengan {explain}, dan pesan tidak dikirim ke orang sungguhan.</p>
      </Dialog>
    </section>
  );
}
