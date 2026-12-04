import { Link } from "@/lib/router";
import { ChevronRight, Newspaper } from "lucide-react";
import { PageHeader, SkeletonList, ErrorState, EmptyState, SyncNote, DemoTag } from "../../components/ui/display";
import { useDemo, useViewState } from "../../lib/demo";
import { news } from "../../lib/fixtures";
import { plainDate } from "../../lib/format";
import { useRetry } from "../../components/more/useRetry";
import { FeatureGate } from "../../components/FeatureGate";

const header = <PageHeader title="Berita" description="Berita kampus dan kabar pendidikan untuk mahasiswa." />;

function NewsContent() {
  const view = useViewState();
  const retry = useRetry();
  const { markSynced, demoMode } = useDemo();
  if (!demoMode) return <div className="mx-auto max-w-[1100px]">{header}<EmptyState icon={<Newspaper />} title="Berita belum tersedia">Sumber berita kampus dan API berita belum tersedia untuk akun server.</EmptyState></div>;
  if (view === "loading") return <div className="mx-auto max-w-[1100px]">{header}<SkeletonList rows={3} label="Memuat berita" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[1100px]">{header}<ErrorState title="Berita belum dapat dimuat" onRetry={retry} /></div>;

  const campus = news.filter((n) => n.section === "kampus");
  const edu = view === "empty" ? [] : news.filter((n) => n.section === "pendidikan");

  return (
    <div className="mx-auto max-w-[1100px]">
      {header}
      {view === "stale" && <div className="mb-4"><SyncNote stale onRefresh={markSynced} /></div>}

      <section aria-labelledby="berita-kampus" className="mb-10">
        <h2 id="berita-kampus" className="mb-3 text-h2 font-bold">Berita kampus</h2>
        {campus.length === 0 ? (
          <div className="rounded-lg border border-dashed border-control bg-surface">
            <EmptyState icon={<Newspaper />} title="Belum ada berita kampus">
              Berita dari kampus akan tampil di sini setelah ada sumber resmi yang terhubung.
            </EmptyState>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="kabar-pendidikan">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="kabar-pendidikan" className="text-h2 font-bold">Kabar pendidikan</h2>
          <DemoTag />
        </div>
        {edu.length === 0 ? (
          <EmptyState icon={<Newspaper />} title="Belum ada kabar pendidikan">Artikel baru akan muncul di sini.</EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {edu.map((n, i) => (
              <li key={n.id} className={i === 0 ? "md:col-span-2" : ""}>
                <Link to={`/app/berita/${n.id}`} className="flex h-full flex-col rounded-lg border border-line bg-surface p-4 hover:bg-subtle md:p-5">
                  <time dateTime={n.at.toISOString()} className="text-caption font-semibold text-muted">{plainDate(n.at)}</time>
                  <h3 className={`mt-1 font-bold [overflow-wrap:anywhere] ${i === 0 ? "text-h2" : "text-h3"}`}>{n.title}</h3>
                  <p className="mt-1 max-w-[70ch] text-label text-muted">{n.summary}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-label font-semibold text-primary">
                    Baca selengkapnya<span className="sr-only">: {n.title}</span><ChevronRight aria-hidden className="size-4" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function News() {
  return <FeatureGate feature="news"><NewsContent /></FeatureGate>;
}
