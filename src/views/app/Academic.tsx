import { createElement } from "react";
import { Link } from "@/lib/router";
import { BookOpen, ChevronRight } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { MODULE_REDIRECTS, type AcademicModule } from "../../lib/academic";
import { useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";

export default function Academic() {
  useDocumentTitle("MyAcademic");
  const { data, loading, error, reload } = useApi<AcademicModule[]>("/api/v1/academic/modules?limit=100");
  const header = <PageHeader title="MyAcademic" description="KRS, KHS, kartu mahasiswa, keuangan, kalender akademik, absensi dan bimbingan." />;
  if (loading && !data) return <div className="max-w-[1100px]">{header}<SkeletonList rows={6} label="Memuat modul akademik" /></div>;
  if (error) return <div className="max-w-[1100px]">{header}<ErrorState title="Daftar modul akademik belum dapat dimuat" onRetry={reload} /></div>;
  const items = data ?? [];
  return (
    <div className="max-w-[1100px]">
      {header}
      {items.length === 0 ? (
        <EmptyState icon={<BookOpen />} title="Belum ada modul akademik">Belum ada modul yang tersedia.</EmptyState>
      ) : <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3">
        {items.map((m) => (
          <li key={m.slug}>
            <Link to={MODULE_REDIRECTS[m.slug] ?? `/app/akademik/${m.slug}`} className="flex h-full min-h-20 items-start gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
              <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary">{createElement(moduleIcon(m.icon), { className: "size-6" })}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{m.title}</span>
                <span className="block text-label text-muted">{m.description}</span>
              </span>
              <ChevronRight aria-hidden className="mt-3 size-5 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>}
    </div>
  );
}
