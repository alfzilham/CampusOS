import { useState, type FormEvent } from "react";
import { Link } from "@/lib/router";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { Alert, Badge, EmptyState, PageHeader, Pagination, SkeletonList, ErrorState } from "../ui/display";
import { Button, ButtonLink } from "../ui/Button";
import { Field, TextInput } from "../ui/forms";
import { Newspaper } from "lucide-react";

export const CATEGORY_LABEL: Record<string, string> = { kampus: "Kampus", akademik: "Akademik", kemahasiswaan: "Kemahasiswaan", beasiswa: "Beasiswa", lainnya: "Lainnya" };
interface Summary { id: string; slug: string; title: string; summary: string; category: string; publishedAt: string | null }
interface Article extends Summary { body: string }

const dateOf = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("id-ID", { dateStyle: "long" }) : "");

export function ServerNewsList() {
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), limit: "10" });
  if (category) params.set("category", category);
  if (applied) params.set("q", applied);
  const { data, pagination, loading, error, reload } = useApi<Summary[]>(`/api/v1/news?${params}`);

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-6">
      <PageHeader title="Berita" description="Berita kampus dan kabar pendidikan untuk mahasiswa." />
      <form role="search" onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(q.trim()); }} className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1"><Field id="news-q" label="Cari berita">{(a) => <TextInput id={a.id} value={q} onChange={(e) => setQ(e.target.value)} />}</Field></div>
        <label className="flex flex-col gap-1.5 text-label font-semibold">Kategori
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal">
            <option value="">Semua</option>{Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <Button type="submit" variant="secondary">Cari</Button>
      </form>
      {loading ? <SkeletonList rows={3} label="Memuat berita" /> : error ? <ErrorState title="Berita belum dapat dimuat" onRetry={reload}>{error.message}</ErrorState> : data && data.length === 0 ? (
        <EmptyState icon={<Newspaper />} title="Belum ada berita">Belum ada berita yang sesuai.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data?.map((n) => (
            <li key={n.id}>
              <Link to={`/app/berita/${n.slug}`} className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4 hover:bg-subtle">
                <span className="flex items-center gap-2"><Badge tone="brand">{CATEGORY_LABEL[n.category] ?? n.category}</Badge><span className="text-caption text-muted">{dateOf(n.publishedAt)}</span></span>
                <span className="text-h3 font-bold">{n.title}</span>
                <span className="text-label text-muted">{n.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pagination && pagination.totalPages > 1 && <Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} />}
    </div>
  );
}

function ReportForm({ newsId }: { newsId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("misinformation");
  const [details, setDetails] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    try { await api("/api/v1/reports", { method: "POST", body: { targetType: "news", targetId: newsId, reason, ...(details.trim() ? { details: details.trim() } : {}) } }); setDone(true); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  if (done) return <Alert tone="success" title="Laporan terkirim">Terima kasih. Admin akan meninjau berita ini.</Alert>;
  if (!open) return <Button variant="tertiary" size="sm" onClick={() => setOpen(true)}>Laporkan berita ini</Button>;
  return (
    <form noValidate onSubmit={submit} className="flex max-w-md flex-col gap-3 rounded-lg border border-line p-4">
      <label className="flex flex-col gap-1.5 text-label font-semibold">Alasan
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal">
          <option value="misinformation">Informasi menyesatkan</option><option value="inappropriate">Tidak pantas</option><option value="abuse">Pelecehan</option><option value="spam">Spam</option><option value="other">Lainnya</option>
        </select>
      </label>
      <Field id="rep-details" label="Keterangan" optional>{(a) => <TextInput id={a.id} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-caption font-semibold text-danger">{error}</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy}>Kirim laporan</Button><Button type="button" variant="tertiary" onClick={() => setOpen(false)}>Batal</Button></div>
    </form>
  );
}

export function ServerNewsDetail({ slug }: { slug: string }) {
  const { data, loading, error, reload } = useApi<Article>(`/api/v1/news/${encodeURIComponent(slug)}`);
  if (loading) return <SkeletonList rows={3} label="Memuat berita" />;
  if (error?.status === 404) return <EmptyState icon={<Newspaper />} title="Berita tidak ditemukan" action={<ButtonLink to="/app/berita" variant="secondary">Kembali ke berita</ButtonLink>}>Berita ini tidak ada atau sudah dihapus.</EmptyState>;
  if (error || !data) return <ErrorState title="Berita belum dapat dimuat" onRetry={reload}>{error?.message}</ErrorState>;
  return (
    <article className="mx-auto flex max-w-[720px] flex-col gap-4">
      <ButtonLink to="/app/berita" variant="tertiary">← Semua berita</ButtonLink>
      <p className="flex items-center gap-2"><Badge tone="brand">{CATEGORY_LABEL[data.category] ?? data.category}</Badge><span className="text-caption text-muted">{dateOf(data.publishedAt)}</span></p>
      <h1 className="text-h1 font-bold">{data.title}</h1>
      <p className="text-body text-muted">{data.summary}</p>
      {/* Plain text only: paragraphs are split on blank lines and never rendered as HTML. */}
      {data.body.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line text-body">{p}</p>)}
      <ReportForm newsId={data.id} />
    </article>
  );
}
