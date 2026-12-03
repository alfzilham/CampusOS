import { Link, useParams } from "@/lib/router";
import { ChevronLeft, ListChecks } from "lucide-react";
import { DemoTag, EmptyState, ErrorState, PageHeader, ResponsiveTable, SkeletonList, SyncNote } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { AttendanceSummary, CourseNotFound, PresenceBadge, useResetView } from "../../components/classes/classUi";
import { courseById, sessionsFor, type Session } from "../../lib/fixtures";
import { plainDate } from "../../lib/format";
import { useDemo, useViewState } from "../../lib/demo";
import { useOwnedClass } from "../../components/classes/useOwnedClass";

export default function ClassPresence() {
  const { id } = useParams();
  const { demoMode } = useDemo();
  const demoCourse = demoMode ? courseById(id ?? "") : undefined;
  const owned = useOwnedClass(id ?? "");
  const view = useViewState();
  const resetView = useResetView();

  if (demoMode && !demoCourse) return <><PageHeader title="Kelas tidak ditemukan" /><CourseNotFound /></>;
  if (!demoMode && owned.status === "loading") return <><PageHeader title="Memuat presensi" /><SkeletonList rows={5} label="Memuat kelas" /></>;
  if (!demoMode && owned.status === "error") return <><PageHeader title="Presensi belum dapat dimuat" /><ErrorState title="Detail kelas belum dapat dimuat" onRetry={owned.refresh} /></>;
  if (!demoMode && owned.status === "missing") return <><PageHeader title="Kelas tidak ditemukan" /><EmptyState icon={<ListChecks />} title="Kelas tidak ditemukan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke daftar kelas</ButtonLink>}>Kelas ini tidak tersedia untuk akun Anda.</EmptyState></>;

  if (!demoMode) {
    const course = owned.course;
    if (!course) return null;
    const back = <Link to={`/app/kelas/${course.id}`} className="mt-6 inline-flex min-h-11 items-center gap-1 rounded-md px-2 -ml-2 text-label font-semibold text-primary hover:bg-green-soft"><ChevronLeft aria-hidden className="size-4" />Kembali ke {course.title}</Link>;
    const header = <PageHeader eyebrow={`${course.code} · ${course.title}`} title="Detail presensi" description="Riwayat presensi belum tersedia dari API." />;
    return <div className="max-w-[900px]">{header}<EmptyState icon={<ListChecks />} title="Riwayat presensi belum tersedia">API belum memiliki data kehadiran untuk kelas ini. Data simulasi hanya ditampilkan dalam mode demo.</EmptyState>{back}</div>;
  }

  const course = demoCourse!;

  const back = (
    <Link to={`/app/kelas/${course.id}`} className="mt-6 inline-flex min-h-11 items-center gap-1 rounded-md px-2 -ml-2 text-label font-semibold text-primary hover:bg-green-soft">
      <ChevronLeft aria-hidden className="size-4" />Kembali ke {course.title}
    </Link>
  );
  const header = <PageHeader eyebrow={`${course.code} · ${course.title}`} title="Detail presensi" description="Status kehadiran per pertemuan. Semua status di halaman ini adalah data contoh." />;

  if (demoMode && view === "loading") return <>{header}<SkeletonList rows={5} label="Memuat presensi" /></>;
  if (demoMode && view === "error") return <>{header}<ErrorState title="Presensi belum dapat dimuat" onRetry={resetView} /></>;

  const rows = view === "empty" ? [] : sessionsFor(course.id).map((s) => ({ ...s, id: String(s.no) }));
  if (!course.attendance || !rows.length)
    return (
      <>{header}
        <EmptyState icon={<ListChecks />} title="Presensi tidak tersedia">
          {course.archived ? "Sumber tidak menyediakan presensi untuk kelas arsip." : "Belum ada data pertemuan untuk kelas ini."}
        </EmptyState>
        {back}
      </>
    );

  return (
    <div className="max-w-[900px]">
      {header}
      <div className="mb-6">
        <AttendanceSummary course={course} />
        <div className="mt-2"><SyncNote stale={view === "stale"} /></div>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-h2 font-bold">Pertemuan</h2>
        <DemoTag />
      </div>
      <ResponsiveTable<Session & { id: string }>
        caption={`Presensi per pertemuan ${course.title} (data contoh)`}
        rows={rows}
        columns={[
          { key: "topic", header: "Pertemuan", primary: true, cell: (s) => s.topic },
          { key: "date", header: "Tanggal", cell: (s) => <span className="tabular">{plainDate(s.date)}</span> },
          { key: "state", header: "Status", cell: (s) => <PresenceBadge state={s.state} /> },
        ]}
      />
      {back}
    </div>
  );
}
