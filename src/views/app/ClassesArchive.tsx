import { Archive } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, Skeleton, SyncNote } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { CourseCard, useResetView } from "../../components/classes/classUi";
import { courses } from "../../lib/fixtures";
import { useViewState } from "../../lib/demo";

const grid = "grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] lg:gap-4";

export default function ClassesArchive() {
  const view = useViewState();
  const resetView = useResetView();
  const header = <PageHeader title="Kelas diarsipkan" description="Kelas dari periode sebelumnya. Kelas arsip hanya dapat dilihat." />;

  if (view === "loading")
    return <>{header}<div aria-busy="true" className={grid}><span className="sr-only">Memuat kelas…</span>{[0, 1].map((i) => <Skeleton key={i} className="h-44 rounded-lg" />)}</div></>;
  if (view === "error") return <>{header}<ErrorState title="Kelas arsip belum dapat dimuat" onRetry={resetView} /></>;

  const rows = view === "empty" ? [] : courses.filter((c) => c.archived);
  return (
    <>
      {header}
      {view === "stale" && <div className="mb-4"><SyncNote stale /></div>}
      {rows.length ? (
        <ul className={grid}>{rows.map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><CourseCard course={c} /></li>)}</ul>
      ) : (
        <EmptyState icon={<Archive />} title="Belum ada kelas yang diarsipkan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke Kelas</ButtonLink>}>
          Kelas yang diarsipkan dosen akan muncul di sini setelah periode berakhir.
        </EmptyState>
      )}
    </>
  );
}
