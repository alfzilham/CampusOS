import { useParams } from "@/lib/router";
import { ArrowLeft, Newspaper } from "lucide-react";
import { PageHeader, SkeletonList, ErrorState, EmptyState, DemoTag } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { useDemo, useViewState } from "../../lib/demo";
import { news } from "../../lib/fixtures";
import { longDate } from "../../lib/format";
import { useRetry } from "../../components/more/useRetry";
import { FeatureGate } from "../../components/FeatureGate";

function NewsDetailContent() {
  const { id } = useParams();
  const { demoMode } = useDemo();
  const view = useViewState();
  const retry = useRetry();
  const n = news.find((x) => x.id === id);
  if (!demoMode) return <EmptyState icon={<Newspaper />} title="Berita belum tersedia">API berita belum tersedia untuk akun server.</EmptyState>;
  if (view === "loading") return <SkeletonList rows={3} label="Memuat berita" />;
  if (view === "error") return <ErrorState title="Berita belum dapat dimuat" onRetry={retry} />;
  if (!n)
    return (
      <EmptyState icon={<Newspaper />} title="Berita tidak ditemukan" action={<ButtonLink to="/app/berita" variant="secondary">Kembali ke berita</ButtonLink>}>
        Berita ini tidak ada atau sudah dihapus.
      </EmptyState>
    );
  return (
    <article className="mx-auto max-w-[720px]">
      <PageHeader eyebrow={n.section === "kampus" ? "Berita kampus" : "Kabar pendidikan"} title={n.title} description={<time dateTime={n.at.toISOString()}>{longDate(n.at)}</time>} />
      <div className="mb-4"><DemoTag>Artikel contoh</DemoTag></div>
      <p className="mb-4 text-h3 font-semibold text-ink">{n.summary}</p>
      <div className="flex flex-col gap-4 text-body">
        {n.body.map((p, i) => <p key={i} className="max-w-[70ch]">{p}</p>)}
      </div>
      <ButtonLink to="/app/berita" variant="secondary" className="mt-8" icon={<ArrowLeft aria-hidden className="size-5" />}>Kembali ke berita</ButtonLink>
    </article>
  );
}

export default function NewsDetail() {
  return <FeatureGate feature="news"><NewsDetailContent /></FeatureGate>;
}
