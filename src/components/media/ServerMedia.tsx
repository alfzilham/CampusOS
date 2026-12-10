// The signed-in person's own files. Uploads are limited and downloads go through short-lived signed URLs.
import { useRef, useState } from "react";
import { FileText, FolderOpen, Trash2, Upload } from "lucide-react";
import { api, ApiError, formatBytes, openMediaFile, uploadMedia, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { useAppState } from "../../lib/app-state";
import { Alert, Badge, EmptyState, ErrorState, PageHeader, Pagination, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import { SearchInput, Segmented } from "../ui/forms";
import { Dialog } from "../ui/overlay";

interface MediaItem { id: string; name: string; contentType: string; size: number; purpose: "general" | "message" | "submission"; createdAt: string }
type Filter = "semua" | "general" | "message" | "submission";
const FILTERS: { value: Filter; label: string }[] = [{ value: "semua", label: "Semua" }, { value: "general", label: "Umum" }, { value: "message", label: "Pesan" }, { value: "submission", label: "Tugas" }];
const PURPOSE = { general: "Umum", message: "Pesan", submission: "Tugas" } as const;
const TYPE = { "application/pdf": "PDF", "image/png": "PNG", "image/jpeg": "JPEG", "image/webp": "WebP", "text/plain": "Teks" } as Record<string, string>;
const MAX_FILES = 50;

export function ServerMedia() {
  useDocumentTitle("Media");
  const { toast } = useAppState();
  const [q, setQ] = useState("");
  const [purpose, setPurpose] = useState<Filter>("semua");
  const [page, setPage] = useState(1);
  const { data, pagination, loading, error, reload } = useApi<MediaItem[]>(`/api/v1/media?page=${page}&limit=20${purpose !== "semua" ? `&purpose=${purpose}` : ""}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [removing, setRemoving] = useState<MediaItem | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true); setUploadError("");
    try { await uploadMedia(file, "general"); toast("Berkas diunggah.", "success"); setPage(1); reload(); } catch (e) { setUploadError((e as ApiError).message); } finally { setUploading(false); if (input.current) input.current.value = ""; }
  };
  const open = (item: MediaItem) => openMediaFile(item.id).catch((e: ApiError) => toast(e.message, "error"));
  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try { await api(`/api/v1/media/${removing.id}`, { method: "DELETE" }); toast("Berkas dihapus.", "success"); setRemoving(null); reload(); } catch (e) { toast((e as ApiError).message, "error"); setRemoving(null); } finally { setBusy(false); }
  };

  const total = pagination?.total ?? data?.length ?? 0;
  return (
    <div className="mx-auto max-w-[800px]">
      <PageHeader title="Media" description="Berkas yang Anda unggah, termasuk lampiran pesan dan tugas. Hanya Anda yang dapat membukanya, kecuali orang yang Anda kirimi."
        actions={<Button icon={<Upload aria-hidden className="size-5" />} disabled={uploading} onClick={() => input.current?.click()}>{uploading ? "Mengunggah…" : "Unggah berkas"}</Button>} />
      <input ref={input} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" className="sr-only" aria-label="Pilih berkas untuk diunggah" onChange={(e) => void upload(e.target.files?.[0])} />
      <p className="mb-4 text-caption text-muted">PDF, PNG, JPEG, WebP atau teks, maksimal 4 MB per berkas dan {MAX_FILES} berkas per akun. {total > 0 && <span className="tabular">Terpakai {total} dari {MAX_FILES}.</span>}</p>
      {uploadError && <div className="mb-4"><Alert tone="error" title="Berkas belum dapat diunggah" urgent>{uploadError}</Alert></div>}

      <div className="mb-5 flex flex-col gap-3">
        <SearchInput label="Cari berkas" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari nama berkas" />
        <Segmented label="Tujuan berkas" value={purpose} onChange={(v) => { setPurpose(v); setPage(1); }} options={FILTERS} />
      </div>

      {loading && !data ? <SkeletonList rows={4} label="Memuat media" /> : error ? (
        <ErrorState title="Media belum dapat dimuat" onRetry={reload}>{error.status === 404 ? "Fitur media belum diaktifkan." : error.message}</ErrorState>
      ) : (data ?? []).length === 0 ? (
        <EmptyState icon={<FolderOpen />} title="Belum ada berkas">Berkas yang Anda unggah dari sini, dari pesan atau dari tugas akan tampil di sini.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Daftar berkas">
          {data!.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
              <FileText aria-hidden className="size-6 shrink-0 text-primary" />
              <button type="button" onClick={() => void open(m)} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-label font-semibold underline-offset-2 hover:underline">{m.name}</span>
                <span className="block text-caption text-muted">{TYPE[m.contentType] ?? m.contentType} · {formatBytes(m.size)} · {new Date(m.createdAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}</span>
              </button>
              <Badge>{PURPOSE[m.purpose]}</Badge>
              <Button variant="tertiary" size="sm" icon={<Trash2 aria-hidden className="size-4" />} onClick={() => setRemoving(m)}>Hapus<span className="sr-only"> {m.name}</span></Button>
            </li>
          ))}
        </ul>
      )}
      {pagination && pagination.totalPages > 1 && <div className="mt-4"><Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} /></div>}

      <Dialog open={!!removing} onClose={() => setRemoving(null)} busy={busy} title="Hapus berkas?" description={removing?.name}
        footer={<><Button variant="secondary" onClick={() => setRemoving(null)}>Batal</Button><Button onClick={() => void remove()} disabled={busy}>{busy ? "Menghapus…" : "Hapus"}</Button></>}>
        <p>Berkas dihapus permanen. Pesan yang memuat berkas ini akan menampilkan pesannya tanpa lampiran. Berkas yang sudah dikumpulkan untuk tugas tidak dapat dihapus.</p>
      </Dialog>
    </div>
  );
}
