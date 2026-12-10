import { Link, useParams, useSearchParams } from "@/lib/router";
import { ClipboardList, ListChecks, MessagesSquare, UserRound } from "lucide-react";
import { Alert, Badge, Card, EmptyState, ErrorState, PageHeader, SkeletonList, Tabs } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { useOwnedClass } from "../../components/classes/useOwnedClass";
import type { ApiClassRecord, ApiClassTask } from "../../lib/classes-data";
import { plainDate, time } from "../../lib/format";

type Tab = "sesi" | "asesmen" | "info";
const TABS: Tab[] = ["sesi", "asesmen", "info"];

export default function ClassDetail() {
  const { id } = useParams();
  const owned = useOwnedClass(id ?? "", true);
  const [params, setParams] = useSearchParams();

  if (owned.status === "loading") return <><PageHeader title="Memuat kelas" /><SkeletonList rows={4} label="Memuat kelas" /></>;
  if (owned.status === "error") return <><PageHeader title="Detail kelas belum dapat dimuat" /><ErrorState title="Detail kelas belum dapat dimuat" onRetry={owned.refresh} /></>;
  const course = owned.course;
  if (owned.status === "missing" || !course) return <><PageHeader title="Kelas tidak ditemukan" /><EmptyState icon={<UserRound />} title="Kelas tidak ditemukan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke daftar kelas</ButtonLink>}>Kelas ini tidak ada atau Anda tidak lagi terdaftar di dalamnya.</EmptyState></>;

  const q = params.get("tab") as Tab | null;
  const tab: Tab = q && TABS.includes(q) ? q : "sesi";
  const setTab = (t: Tab) => { params.set("tab", t); setParams(params, { replace: true }); };

  return (
    <>
      <PageHeader
        eyebrow={`${course.code} · Kelas ${course.section}`}
        title={course.title}
        description={course.termLabel}
        actions={<div className="flex flex-wrap gap-2">
          <ButtonLink variant="secondary" to={`/app/kelas/${course.id}/presensi`} icon={<ListChecks aria-hidden className="size-4" />}>Presensi</ButtonLink>
          <ButtonLink variant="secondary" to="/app/obrolan" icon={<MessagesSquare aria-hidden className="size-4" />}>Grup kelas</ButtonLink>
        </div>}
      />
      {course.archived && <div className="mb-5"><Alert tone="info" title="Diarsipkan">Kelas ini dari periode {course.termLabel} dan hanya dapat dilihat.</Alert></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
        <div className="min-w-0">
          <Tabs label="Bagian kelas" value={tab} onChange={setTab} tabs={[
            { value: "sesi", label: "Sesi" },
            { value: "asesmen", label: "Tugas", count: owned.tasks.length },
            { value: "info", label: "Info" },
          ]}>
            {tab === "sesi" && <ApiSessions course={course} />}
            {tab === "asesmen" && <ApiAssessments tasks={owned.tasks} />}
            {tab === "info" && <Metadata course={course} />}
          </Tabs>
        </div>
        <aside className="hidden lg:block" aria-label="Informasi kelas"><div className="sticky top-24"><Metadata course={course} /></div></aside>
      </div>
    </>
  );
}

function Metadata({ course }: { course: ApiClassRecord }) {
  const rows: [string, string][] = [["Kode", course.code], ["Kelas", course.section], ["Periode", course.termLabel], ["SKS", String(course.sks)]];
  return (
    <Card className="p-4">
      <h2 className="text-h3 font-bold">Informasi kelas</h2>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-label">
        {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="[overflow-wrap:anywhere]">{v}</dd></div>)}
      </dl>
      <p className="mt-3 text-caption text-muted">RPS, kontrak dan pengumuman kelas ada di menu RPS dan Kontrak kuliah.</p>
    </Card>
  );
}

function ApiSessions({ course }: { course: ApiClassRecord }) {
  if (!course.events.length) return <EmptyState icon={<ListChecks />} title="Jadwal kelas belum tersedia">Jadwal pertemuan muncul setelah dosen atau admin mengisinya.</EmptyState>;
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

function ApiAssessments({ tasks }: { tasks: ApiClassTask[] }) {
  if (!tasks.length) return <EmptyState icon={<ClipboardList />} title="Belum ada tugas untuk kelas ini">Tugas dari dosen akan muncul di sini.</EmptyState>;
  const labels = { assigned: "Ditugaskan", "not-submitted": "Belum diserahkan", done: "Selesai" };
  return (
    <>
      <p className="mb-3 text-caption text-muted">Tugas dari dosen kelas ini. Buka tugas untuk mengumpulkan jawaban dan melihat nilai.</p>
      <ul className="flex flex-col gap-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <Link to={`/app/tugas/${task.id}`} className="flex min-h-[72px] items-center gap-3 rounded-lg border border-line bg-surface p-3 hover:bg-subtle">
              <span className="min-w-0 flex-1"><span className="block text-label font-semibold">{task.title}</span><span className="block text-caption text-muted">{task.dueAt ? `${plainDate(new Date(task.dueAt))} · ${time(new Date(task.dueAt))} WIB` : "Tanpa tenggat"}</span></span>
              <Badge tone={task.status === "done" ? "success" : task.status === "not-submitted" ? "danger" : "neutral"}>{labels[task.status]}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
