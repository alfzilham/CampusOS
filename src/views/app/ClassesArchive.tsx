import { Archive } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, Skeleton, SyncNote } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { ApiCourseCard, CourseCard, useResetView } from "../../components/classes/classUi";
import { useOwnedClasses } from "../../components/classes/useOwnedClasses";
import { courses } from "../../lib/fixtures";
import { useDemo, useViewState } from "../../lib/demo";
import type { ApiClassRecord } from "../../lib/classes-data";
import type { Course } from "../../lib/fixtures";

const grid = "grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] lg:gap-4";

export default function ClassesArchive() {
  const view = useViewState();
  const resetView = useResetView();
  const { demoMode } = useDemo();
  const owned = useOwnedClasses(true);
  const header = <PageHeader title="Kelas diarsipkan" description="Kelas dari periode sebelumnya. Kelas arsip hanya dapat dilihat." />;
  const loading = demoMode ? view === "loading" : owned.status === "loading";
  const failed = demoMode ? view === "error" : owned.status === "error";

  if (loading)
    return <>{header}<div aria-busy="true" className={grid}><span className="sr-only">Memuat kelas…</span>{[0, 1].map((i) => <Skeleton key={i} className="h-44 rounded-lg" />)}</div></>;
  if (failed) return <>{header}<ErrorState title="Kelas arsip belum dapat dimuat" onRetry={demoMode ? resetView : owned.refresh} /></>;

  const demoRows = view === "empty" ? [] : courses.filter((c) => c.archived);
  const rows = demoMode ? demoRows : owned.classes;
  return (
    <>
      {header}
      {demoMode && view === "stale" && <div className="mb-4"><SyncNote stale /></div>}
      {rows.length ? (
        <ul className={grid}>{demoMode
          ? (rows as Course[]).map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><CourseCard course={c} /></li>)
          : (rows as ApiClassRecord[]).map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><ApiCourseCard course={c} /></li>)}</ul>
      ) : (
        <EmptyState icon={<Archive />} title="Belum ada kelas yang diarsipkan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke Kelas</ButtonLink>}>
          Kelas yang ditandai sebagai arsip pada akun Anda akan muncul di sini.
        </EmptyState>
      )}
    </>
  );
}
