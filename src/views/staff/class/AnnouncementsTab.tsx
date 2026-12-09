import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../../lib/staff-api";
import { Button } from "../../../components/ui/Button";
import { Field, TextArea, TextInput } from "../../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../../components/staff/StaffUi";

interface Announcement { id: string; title: string; body: string; createdAt: string; authorName: string | null }

export function AnnouncementsTab({ offeringId }: { offeringId: string }) {
  const { data, loading, error, reload } = useApi<Announcement[]>(`/api/v1/academic/offerings/${offeringId}/announcements`);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<{ title?: string; body?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const post = async (event: FormEvent) => {
    event.preventDefault();
    const next = { title: title.trim().length >= 3 ? undefined : "Judul minimal 3 karakter.", body: body.trim().length >= 5 ? undefined : "Isi minimal 5 karakter." };
    setErrors(next);
    if (next.title || next.body) return;
    setBusy(true);
    try {
      await api(`/api/v1/lecturer/offerings/${offeringId}/announcements`, { method: "POST", body: { title: title.trim(), body: body.trim() } });
      setTitle(""); setBody(""); reload();
    } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Hapus pengumuman ini?")) return;
    try { await api(`/api/v1/lecturer/announcements/${id}`, { method: "DELETE" }); reload(); } catch (e) { setErrors({ form: (e as ApiError).message }); }
  };

  return (
    <div className="flex flex-col gap-6">
      <Section title="Pengumuman baru" description="Peserta menerima notifikasi di aplikasi.">
        <form noValidate onSubmit={post} className="flex max-w-xl flex-col gap-4">
          <Field id="ann-title" label="Judul" error={errors.title}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Field id="ann-body" label="Isi" error={errors.body ?? errors.form}>{(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
          <Button type="submit" disabled={busy}>{busy ? "Mengirim…" : "Kirim pengumuman"}</Button>
        </form>
      </Section>
      <Section title="Riwayat">
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada pengumuman.</Empty> : (
            <ul className="flex flex-col gap-3">
              {data?.map((a) => (
                <li key={a.id} className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold">{a.title}</h3>
                    <Button variant="tertiary" size="sm" onClick={() => remove(a.id)} aria-label={`Hapus pengumuman ${a.title}`}>Hapus</Button>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-label">{a.body}</p>
                  <p className="mt-2 text-caption text-muted">{a.authorName ?? "Dosen"} · {formatDateTime(a.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Section>
    </div>
  );
}
