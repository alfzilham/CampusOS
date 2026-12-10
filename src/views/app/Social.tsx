import { ExternalLink, Share2, ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader } from "../../components/ui/display";
import { SOCIAL_LINKS } from "../../lib/help";

export default function Social() {
  return (
    <div className="mx-auto flex max-w-[760px] flex-col gap-8">
      <PageHeader title="Sosial" description="Tautan media sosial resmi CampusOS." />
      {SOCIAL_LINKS.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface">
          <EmptyState icon={<Share2 />} title="Belum ada tautan sosial resmi">Tautan hanya ditampilkan setelah akunnya diverifikasi milik CampusOS. Sampai saat itu halaman ini sengaja kosong agar tidak ada tautan palsu.</EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {SOCIAL_LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle">
                <ExternalLink aria-hidden className="size-5 text-primary" />
                <span className="min-w-0 flex-1"><span className="block text-label font-semibold">{l.platform}</span><span className="block text-caption text-muted">{l.handle}</span></span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="flex gap-2 text-caption text-muted"><ShieldCheck aria-hidden className="size-4 shrink-0" />Waspadai akun yang mengatasnamakan CampusOS. Kami tidak pernah meminta kata sandi lewat media sosial.</p>
    </div>
  );
}
