import { Archive } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, Skeleton } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { ApiCourseCard } from "../../components/classes/classUi";
import { useOwnedClasses } from "../../components/classes/useOwnedClasses";

const grid = "grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] lg:gap-4";

export default function ClassesArchive() {
  const owned = useOwnedClasses(true);
  const header = <PageHeader title="Kelas diarsipkan" description="Kelas dari periode sebelumnya. Kelas arsip hanya dapat dilihat." />;
  if (owned.status === "loading")
    return <>{header}<div aria-busy="true" className={grid}><span className="sr-only">Memuat kelas…</span>{[0, 1].map((i) => <Skeleton key={i} className="h-44 rounded-lg" />)}</div></>;
  if (owned.status === "error") return <>{header}<ErrorState title="Kelas arsip belum dapat dimuat" onRetry={owned.refresh} /></>;
  return (
    <>
      {header}
      {owned.classes.length ? (
        <ul className={grid}>{owned.classes.map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><ApiCourseCard course={c} /></li>)}</ul>
      ) : (
        <EmptyState icon={<Archive />} title="Belum ada kelas yang diarsipkan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke Kelas</ButtonLink>}>
          Kelas yang diarsipkan dosen atau admin akan muncul di sini.
        </EmptyState>
      )}
    </>
  );
}
