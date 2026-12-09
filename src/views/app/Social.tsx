import { AtSign, Share2, ShieldCheck } from "lucide-react";
import { PageHeader, EmptyState, SkeletonList, ErrorState, Badge } from "../../components/ui/display";
import { useDemo, useViewState } from "../../lib/demo";
import { socialLinks } from "../../lib/fixtures";
import { useRetry } from "../../components/more/useRetry";

export default function Social() {
  const view = useViewState();
  const { demoMode } = useDemo();
  const retry = useRetry();
  const header = <PageHeader title="Sosial" description="Tautan media sosial resmi CampusOS." />;
  if (view === "loading") return <div className="mx-auto max-w-[760px]">{header}<SkeletonList rows={2} label="Memuat tautan" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[760px]">{header}<ErrorState title="Tautan belum dapat dimuat" onRetry={retry} /></div>;
  const links = !demoMode || view === "empty" ? [] : socialLinks;

  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-8">
      {header}
      {links.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface">
          <EmptyState icon={<Share2 />} title="Belum ada tautan sosial resmi">
            Tautan hanya ditampilkan setelah akunnya diverifikasi milik CampusOS. Sampai saat itu, halaman ini sengaja kosong agar tidak ada tautan palsu.
          </EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle">
                <i className={`bi ${l.icon} text-[22px] text-primary`} aria-hidden />
                <span className="flex-1 text-label font-semibold">{l.platform}</span>
                <span className="sr-only">(membuka tab baru)</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="pratinjau-sosial" className="rounded-lg border border-dashed border-control p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 id="pratinjau-sosial" className="text-label font-bold">Pratinjau desain</h2>
          <Badge>Bukan tautan sungguhan</Badge>
        </div>
        <p className="mb-3 text-caption text-muted">Begini bentuk baris tautan setelah ada akun yang terverifikasi. Baris ini tidak bisa diklik.</p>
        <div aria-hidden className="flex min-h-14 items-center gap-3 rounded-md border border-line bg-surface px-4 py-3">
          <AtSign aria-hidden className="size-[22px] text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block text-label font-semibold">Instagram</span>
            <span className="block text-caption text-muted">@nama-akun-resmi</span>
          </span>
          <Badge tone="success" icon={<ShieldCheck className="size-3.5" />}>Terverifikasi</Badge>
        </div>
      </section>
    </div>
  );
}
