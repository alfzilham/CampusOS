import { useParams } from "@/lib/router";
import { ArrowLeft, BookOpen, Construction, SearchX } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { academicModules } from "../../lib/fixtures";

export default function AcademicModule() {
  const { module } = useParams();
  const m = academicModules.find((x) => x.slug === module);
  if (!m)
    return (
      <>
        <PageHeader title="Modul tidak ditemukan" />
        <EmptyState icon={<SearchX />} title="Modul ini tidak ada di MyAcademic" action={<ButtonLink to="/app/akademik" variant="secondary">Kembali ke MyAcademic</ButtonLink>}>
          Tautan mungkin salah ketik atau modulnya sudah tidak tersedia.
        </EmptyState>
      </>
    );
  const Icon = moduleIcon(m.icon);
  return (
    <div className="max-w-[760px]">
      <PageHeader
        title={m.title}
        description={m.description}
        eyebrow={<span className="inline-flex items-center gap-2"><Icon aria-hidden className="size-5 text-primary" />MyAcademic</span>}
      />
      <Card className="p-5">
        <Badge tone="warning" icon={<Construction aria-hidden className="size-3.5" />}>Belum tersedia di prototipe</Badge>
        <h2 className="mt-4 text-h2 font-bold">Tampilan modul belum tersedia dalam referensi</h2>
        <p className="mt-2 text-body text-muted">
          Menu {m.title} hanya terlihat sebagai pintasan. Menampilkan isinya akan membutuhkan integrasi resmi dengan sistem kampus,
          dan keputusan itu BELUM DIPUTUSKAN. Prototipe tidak menampilkan data {m.title.toLowerCase()} rekaan.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <ButtonLink to="/app/akademik" variant="secondary" icon={<ArrowLeft aria-hidden className="size-4" />}>Kembali ke MyAcademic</ButtonLink>
          <ButtonLink to="/docs/batasan-integrasi" variant="tertiary" icon={<BookOpen aria-hidden className="size-4" />}>Baca batasan integrasi</ButtonLink>
        </div>
      </Card>
    </div>
  );
}
