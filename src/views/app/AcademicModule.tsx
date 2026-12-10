import { createElement, type ComponentType } from "react";
import { Navigate, useParams } from "@/lib/router";
import { ArrowLeft, SearchX } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { CalendarModule, CardModule, FinanceModule, KhsModule, KrsModule } from "../../components/academic/modules/AcademicModules";
import { MODULE_REDIRECTS, type AcademicModule as Module } from "../../lib/academic";
import { useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";

const SCREENS: Record<string, ComponentType> = {
  krs: KrsModule,
  khs: KhsModule,
  "kartu-mahasiswa": CardModule,
  keuangan: FinanceModule,
  "kalender-akademik": CalendarModule,
};

export default function AcademicModule() {
  const { module } = useParams();
  const slug = typeof module === "string" ? module : "";
  const { data, loading, error, reload } = useApi<Module>(slug && !MODULE_REDIRECTS[slug] ? `/api/v1/academic/modules/${encodeURIComponent(slug)}` : null);
  useDocumentTitle(data?.title ?? "MyAcademic");

  if (MODULE_REDIRECTS[slug]) return <Navigate to={MODULE_REDIRECTS[slug]} replace />;
  const back = <ButtonLink to="/app/akademik" variant="secondary" className="mt-8" icon={<ArrowLeft aria-hidden className="size-4" />}>Kembali ke MyAcademic</ButtonLink>;
  if (loading && !data) return <div className="max-w-[900px]"><PageHeader title="Memuat modul" /><SkeletonList rows={3} label="Memuat modul akademik" /></div>;
  const Screen = SCREENS[slug];
  if (error?.status === 404 || (!loading && !error && !data) || (data && !Screen)) {
    return <><PageHeader title="Modul tidak ditemukan" /><EmptyState icon={<SearchX />} title="Modul ini tidak ada di MyAcademic" action={<ButtonLink to="/app/akademik" variant="secondary">Kembali ke MyAcademic</ButtonLink>}>Tautan mungkin salah ketik atau modulnya sudah tidak tersedia.</EmptyState></>;
  }
  if (error) return <div className="max-w-[900px]"><PageHeader title="Modul belum dapat dimuat" /><ErrorState title="Modul akademik belum dapat dimuat" onRetry={reload} /></div>;
  const m = data!;
  return (
    <div className="max-w-[900px]">
      <PageHeader title={m.title} description={m.description} eyebrow={<span className="inline-flex items-center gap-2">{createElement(moduleIcon(m.icon), { "aria-hidden": true, className: "size-5 text-primary" })}MyAcademic</span>} />
      <Screen />
      {back}
    </div>
  );
}
