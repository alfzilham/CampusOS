import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader, Pagination } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextArea, TextInput } from "../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../components/staff/StaffUi";
import { CATEGORY_LABEL } from "../../components/news/ServerNews";

interface Article { id: string; slug: string; title: string; summary: string; body: string; category: string; status: "draft" | "published"; publishedAt: string | null; updatedAt: string }

function Editor({ article, onSaved, onCancel }: { article: Article | null; onSaved: () => void; onCancel?: () => void }) {
  const [title, setTitle] = useState(article?.title ?? "");
  const [summary, setSummary] = useState(article?.summary ?? "");
  const [body, setBody] = useState(article?.body ?? "");
  const [category, setCategory] = useState(article?.category ?? "kampus");
  const [errors, setErrors] = useState<{ title?: string; summary?: string; body?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const next = {
      title: title.trim().length >= 5 ? undefined : "Judul minimal 5 karakter.",
      summary: summary.trim().length >= 10 ? undefined : "Ringkasan minimal 10 karakter.",
      body: body.trim().length >= 20 ? undefined : "Isi minimal 20 karakter.",
    };
    setErrors(next);
    if (next.title || next.summary || next.body) return;
    setBusy(true);
    try {
      const payload = { title: title.trim(), summary: summary.trim(), body: body.trim(), category };
      if (article) await api(`/api/v1/admin/news/${article.id}`, { method: "PATCH", body: payload });
      else { await api("/api/v1/admin/news", { method: "POST", body: payload }); setTitle(""); setSummary(""); setBody(""); }
      onSaved();
    } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };

  return (
    <form noValidate onSubmit={save} className="flex max-w-2xl flex-col gap-4">
      <Field id={`n-title-${article?.id ?? "new"}`} label="Judul" error={errors.title}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
      <Field id={`n-sum-${article?.id ?? "new"}`} label="Ringkasan" error={errors.summary}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={300} value={summary} onChange={(e) => setSummary(e.target.value)} />}</Field>
      <label className="flex flex-col gap-1.5 text-label font-semibold">Kategori
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal">{Object.entries(CATEGORY_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <Field id={`n-body-${article?.id ?? "new"}`} label="Isi berita" hint="Teks biasa. Pisahkan paragraf dengan baris kosong." error={errors.body}>{(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} className="min-h-48" maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      {errors.form && <Alert tone="error" title="Gagal menyimpan">{errors.form}</Alert>}
      <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy ? "Menyimpan…" : article ? "Simpan perubahan" : "Simpan draf"}</Button>{onCancel && <Button type="button" variant="tertiary" onClick={onCancel}>Batal</Button>}</div>
    </form>
  );
}

export default function AdminNews() {
  useDocumentTitle("Berita");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const params = new URLSearchParams({ page: String(page), limit: "10" });
  if (status) params.set("status", status);
  const { data, pagination, loading, error, reload } = useApi<Article[]>(`/api/v1/admin/news?${params}`);

  const act = async (path: string, method = "POST") => {
    setMessage("");
    try { await api(path, { method }); reload(); } catch (e) { setMessage((e as ApiError).message); }
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Berita" description="Tulis, terbitkan, dan tarik berita kampus. Hanya berita terbit yang terlihat oleh pengguna." />
      <Section title="Berita baru"><Editor article={null} onSaved={reload} /></Section>
      <Section title="Daftar berita">
        <label className="flex max-w-48 flex-col gap-1.5 text-label font-semibold">Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal"><option value="">Semua</option><option value="draft">Draf</option><option value="published">Terbit</option></select>
        </label>
        {message && <Alert tone="error" title="Gagal">{message}</Alert>}
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada berita.</Empty> : (
            <ul className="flex flex-col gap-3">
              {data?.map((n) => (
                <li key={n.id} className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold">{n.title}</h3>
                    <span className="flex items-center gap-2"><Badge tone="brand">{CATEGORY_LABEL[n.category] ?? n.category}</Badge><Badge tone={n.status === "published" ? "success" : "neutral"}>{n.status === "published" ? "Terbit" : "Draf"}</Badge></span>
                  </div>
                  <p className="mt-1 text-label text-muted">{n.summary}</p>
                  <p className="mt-1 text-caption text-muted">Diubah {formatDateTime(n.updatedAt)}{n.publishedAt ? ` · Terbit ${formatDateTime(n.publishedAt)}` : ""}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {n.status === "draft" ? <Button size="sm" onClick={() => act(`/api/v1/admin/news/${n.id}/publish`)} aria-label={`Terbitkan ${n.title}`}>Terbitkan</Button> : <Button size="sm" variant="secondary" onClick={() => act(`/api/v1/admin/news/${n.id}/unpublish`)} aria-label={`Tarik ${n.title}`}>Tarik</Button>}
                    <Button size="sm" variant="secondary" onClick={() => setEditing(editing === n.id ? null : n.id)} aria-label={`Ubah ${n.title}`}>Ubah</Button>
                    <Button size="sm" variant="tertiary" onClick={() => { if (window.confirm(`Hapus "${n.title}"?`)) void act(`/api/v1/admin/news/${n.id}`, "DELETE"); }} aria-label={`Hapus ${n.title}`}>Hapus</Button>
                  </div>
                  {editing === n.id && <div className="mt-4 border-t border-line pt-4"><Editor article={n} onSaved={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} /></div>}
                </li>
              ))}
            </ul>
          )}
        </Async>
        {pagination && pagination.totalPages > 1 && <Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} />}
      </Section>
    </div>
  );
}
