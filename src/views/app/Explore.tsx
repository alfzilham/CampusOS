import { useState } from "react";
import { Compass, Info, SearchX, Clock } from "lucide-react";
import { PageHeader, SkeletonList, ErrorState, EmptyState, SyncNote, DemoTag, Badge, Alert } from "../../components/ui/display";
import { SearchInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/overlay";
import { useDemo, useViewState } from "../../lib/demo";
import { explore, type ExploreCourse } from "../../lib/fixtures";
import { useRetry } from "../../components/more/useRetry";
import { FeatureGate } from "../../components/FeatureGate";

const header = <PageHeader title="Jelajah" description="Temukan kelas dari Kelas Merdeka dan SPADA." actions={<DemoTag>Contoh katalog, bukan katalog aktif</DemoTag>} />;

function ExploreContent() {
  const view = useViewState();
  const { markSynced, demoMode } = useDemo();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<ExploreCourse | null>(null);
  const retry = useRetry();

  if (!demoMode) return <div className="mx-auto max-w-[1280px]"><PageHeader title="Jelajah" description="Katalog eksternal belum tersedia." /><EmptyState icon={<Compass />} title="Katalog belum tersedia">Sumber katalog Kelas Merdeka atau SPADA belum disetujui dan API katalog belum tersedia.</EmptyState></div>;

  if (view === "loading") return <div className="mx-auto max-w-[1280px]">{header}<SkeletonList rows={4} label="Memuat katalog contoh" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[1280px]">{header}<ErrorState title="Katalog contoh belum dapat dimuat" onRetry={retry} /></div>;

  const all = view === "empty" ? [] : explore;
  const term = q.trim().toLowerCase();
  const rows = all.filter((c) => (c.title + " " + c.provider).toLowerCase().includes(term));

  return (
    <div className="mx-auto max-w-[1280px]">
      {header}
      <div className="mb-6 flex flex-col gap-3 md:max-w-[560px]">
        <SearchInput label="Cari kelas contoh" value={q} onChange={setQ} placeholder="Cari judul atau penyelenggara" />
        {view === "stale" && <SyncNote stale onRefresh={markSynced} />}
      </div>

      {all.length === 0 ? (
        <EmptyState icon={<Compass />} title="Belum ada kelas di katalog contoh">Kelas Merdeka dan SPADA akan muncul di sini jika sumber katalog sudah diputuskan.</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState icon={<SearchX />} title={`Tidak ada kelas untuk “${q}”`} action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>}>
          Coba kata kunci lain, misalnya “statistika” atau “kalkulus”.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-8">
          {(["Kelas Merdeka", "SPADA"] as const).map((g) => {
            const list = rows.filter((c) => c.group === g);
            if (!list.length) return null;
            return (
              <section key={g} aria-labelledby={`ex-${g}`}>
                <h2 id={`ex-${g}`} className="mb-1 text-h2 font-bold">{g}<span className="ml-2 text-label font-semibold text-muted tabular">{list.length}</span></h2>
                <p className="mb-3 text-label text-muted">{g === "SPADA" ? "Contoh kelas daring lintas kampus." : "Contoh kelas pengembangan di luar program studi."}</p>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-3">
                  {list.map((c, i) => (
                    <li key={c.id} className={`flex min-w-0 flex-col rounded-lg border border-line bg-surface p-4 ${i === 0 && g === "Kelas Merdeka" ? "md:border-primary/40" : ""}`}>
                      <div className="mb-2 flex flex-wrap gap-2">
                        <Badge tone={g === "SPADA" ? "info" : "success"}>{g}</Badge>
                        <Badge icon={<Clock aria-hidden className="size-3.5" />}><span className="tabular">{c.weeks} minggu</span></Badge>
                      </div>
                      <h3 className="text-h3 font-bold [overflow-wrap:anywhere]">{c.title}</h3>
                      <p className="mt-0.5 text-label text-muted">{c.provider}</p>
                      <Button variant="secondary" className="mt-4 self-start" onClick={() => setPicked(c)}>Lihat detail</Button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <Dialog
        open={!!picked}
        onClose={() => setPicked(null)}
        title={picked?.title ?? ""}
        description={picked ? `${picked.group} · ${picked.provider} · ${picked.weeks} minggu` : undefined}
        footer={<Button onClick={() => setPicked(null)}>Mengerti</Button>}
      >
        <Alert tone="info" title="Ini contoh kelas">
          Kartu ini hanya memperlihatkan bentuk katalog. Pendaftaran tidak dibuat dan tidak ada tautan ke situs penyelenggara, karena katalog aktif belum terhubung.
        </Alert>
        <p className="mt-4 flex gap-2 text-label text-muted">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          Untuk mendaftar kelas Kelas Merdeka atau SPADA yang sebenarnya, ikuti informasi resmi dari program studi Anda.
        </p>
      </Dialog>
    </div>
  );
}

export default function Explore() {
  return <FeatureGate feature="explore"><ExploreContent /></FeatureGate>;
}
