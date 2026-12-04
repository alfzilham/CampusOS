import { useState } from "react";
import { FileX, FolderOpen, SearchX } from "lucide-react";
import { PageHeader, SkeletonList, ErrorState, EmptyState, SyncNote, DemoTag, AttachmentRow, Alert } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { SearchInput, Segmented } from "../../components/ui/forms";
import { Dialog } from "../../components/ui/overlay";
import { useDemo, useViewState } from "../../lib/demo";
import { courseById, media, type MediaItem } from "../../lib/fixtures";
import { plainDate, time } from "../../lib/format";
import { useRetry } from "../../components/more/useRetry";
import { FeatureGate } from "../../components/FeatureGate";

type Filter = "semua" | "pdf" | "doc" | "image" | "slide";
const filters: { value: Filter; label: string }[] = [
  { value: "semua", label: "Semua" }, { value: "pdf", label: "PDF" }, { value: "doc", label: "Dokumen" }, { value: "image", label: "Gambar" }, { value: "slide", label: "Presentasi" },
];

function MediaContent() {
  const view = useViewState();
  const retry = useRetry();
  const { markSynced, demoMode } = useDemo();
  const [q, setQ] = useState("");
  const [type, setType] = useState<Filter>("semua");
  const [preview, setPreview] = useState<MediaItem | null>(null);

  const header = <PageHeader title="Media" description="Berkas yang pernah Anda unggah ke tugas." actions={<DemoTag>Berkas contoh</DemoTag>} />;
  if (!demoMode) return <div className="mx-auto max-w-[800px]"><PageHeader title="Media" description="Berkas yang Anda unggah ke tugas." /><EmptyState icon={<FolderOpen />} title="API media belum tersedia">Berkas contoh tidak ditampilkan pada akun server.</EmptyState></div>;
  if (view === "loading") return <div className="mx-auto max-w-[800px]">{header}<SkeletonList rows={4} label="Memuat media" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[800px]">{header}<ErrorState title="Media belum dapat dimuat" onRetry={retry} /></div>;

  const all = view === "empty" ? [] : media;
  const term = q.trim().toLowerCase();
  const rows = all.filter((m) => (type === "semua" || m.kind === type) && m.name.toLowerCase().includes(term));
  const reset = () => { setQ(""); setType("semua"); };

  return (
    <div className="mx-auto max-w-[800px]">
      {header}
      <div className="mb-5 flex flex-col gap-3">
        <SearchInput label="Cari berkas" value={q} onChange={setQ} placeholder="Cari nama berkas" />
        <Segmented label="Jenis berkas" value={type} onChange={setType} options={filters} />
        {view === "stale" && <SyncNote stale onRefresh={markSynced} />}
      </div>

      {all.length === 0 ? (
        <EmptyState icon={<FolderOpen />} title="Belum ada media">Berkas yang Anda unggah saat menyerahkan tugas akan tampil di sini. Unggah dilakukan dari halaman tugas.</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState icon={<SearchX />} title="Tidak ada berkas yang cocok" action={<Button variant="secondary" onClick={reset}>Hapus filter</Button>}>
          Ubah kata kunci atau pilih jenis berkas lain.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Daftar berkas">
          {rows.map((m) => (
            <li key={m.id} className="flex flex-col gap-1">
              <AttachmentRow name={m.name} kind={m.kind} size={m.size} onOpen={() => setPreview(m)} />
              <p className="px-1 text-caption text-muted">
                {m.courseId && courseById(m.courseId) ? `${courseById(m.courseId)!.title} · ` : ""}Diunggah {plainDate(m.at)}, {time(m.at)} WIB
              </p>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!preview} onClose={() => setPreview(null)} size="lg" title="Pratinjau berkas contoh" description={preview?.name} footer={<Button onClick={() => setPreview(null)}>Tutup</Button>}>
        <div className="flex aspect-[4/3] max-h-[50dvh] w-full flex-col items-center justify-center gap-3 rounded-md border border-dashed border-control bg-subtle p-6 text-center">
          <FileX aria-hidden className="size-10 text-muted" />
          <p className="text-label font-semibold">Isi berkas tidak tersedia di prototipe</p>
          <p className="max-w-[40ch] text-caption text-muted">Ini berkas contoh. Di aplikasi nyata, pratinjau PDF, dokumen, gambar atau presentasi akan tampil di sini.</p>
        </div>
        <div className="mt-4"><Alert tone="info" title="Tidak ada unduhan">Berkas contoh tidak bisa diunduh dan tidak disimpan di server.</Alert></div>
      </Dialog>
    </div>
  );
}

export default function Media() {
  return <FeatureGate feature="media"><MediaContent /></FeatureGate>;
}
