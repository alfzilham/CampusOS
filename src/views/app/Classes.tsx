import { useState } from "react";
import { Link } from "@/lib/router";
import { Archive, BookOpen, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, Skeleton } from "../../components/ui/display";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Combobox } from "../../components/ui/forms";
import { ApiCourseCard } from "../../components/classes/classUi";
import { useOwnedClasses } from "../../components/classes/useOwnedClasses";

const grid = "grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] lg:gap-4";

export default function Classes() {
  const owned = useOwnedClasses(false);
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const term = selectedTerm ?? (owned.activeTermId || "all");

  const header = <PageHeader title="Kelas" description="Kelas yang Anda ikuti pada periode terpilih." actions={<ButtonLink to="/app/jelajah" icon={<Plus aria-hidden className="size-5" />}>Gabung kelas</ButtonLink>} />;

  if (owned.status === "loading")
    return (
      <>{header}
        <div aria-busy="true" className={grid}>
          <span className="sr-only">Memuat kelas…</span>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-52 rounded-lg" />)}
        </div>
      </>
    );
  if (owned.status === "error") return <>{header}<ErrorState title="Daftar kelas belum dapat dimuat" onRetry={owned.refresh} /></>;

  const rows = owned.classes.filter((c) => term === "all" || c.termId === term);

  return (
    <>
      {header}
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        {owned.terms.length > 0 && <Combobox label="Periode" searchable value={term} onChange={setSelectedTerm} className="md:w-64"
          options={[
            ...(owned.activeTermId === "all" ? [{ value: "all", label: "Semua periode" }] : []),
            ...owned.terms.map((t) => ({ value: t.id, label: t.label, hint: t.active ? "Periode berjalan" : undefined })),
          ]} />}
        <Button variant="secondary" size="sm" icon={<RefreshCw aria-hidden className="size-4" />} onClick={owned.refresh}>Perbarui kelas</Button>
      </div>

      {rows.length ? (
        <ul className={grid}>{rows.map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><ApiCourseCard course={c} /></li>)}</ul>
      ) : (
        <EmptyState icon={<BookOpen />} title="Belum ada kelas pada periode ini" action={<ButtonLink to="/app/jelajah" variant="secondary">Cari kelas di Jelajah</ButtonLink>}>
          Kelas muncul di sini setelah Anda terdaftar, termasuk kelas yang Anda ajar atau asisteni.
        </EmptyState>
      )}

      <Link to="/app/kelas/arsip" className="mt-6 flex min-h-14 items-center gap-3 rounded-lg border border-line bg-surface px-4 text-label font-semibold hover:bg-subtle">
        <Archive aria-hidden className="size-5 text-muted" />
        <span className="flex-1">Kelas diarsipkan</span>
        <ChevronRight aria-hidden className="size-5 text-muted" />
      </Link>
    </>
  );
}
