import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/forms";
import { Async, Empty, Section } from "../../components/staff/StaffUi";

interface Event { id: string; title: string; kind: string; startsOn: string; endsOn: string | null }
const KINDS = [["academic", "Akademik"], ["exam", "Ujian"], ["krs", "KRS"], ["holiday", "Libur"], ["other", "Lainnya"]] as const;

export default function AdminCalendar() {
  useDocumentTitle("Kalender akademik");
  const { data, loading, error, reload } = useApi<Event[]>("/api/v1/academic/calendar");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("academic");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [errors, setErrors] = useState<{ title?: string; start?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const next = { title: title.trim().length >= 2 ? undefined : "Isi judul kegiatan.", start: startsOn ? (endsOn && endsOn < startsOn ? "Tanggal selesai sebelum tanggal mulai." : undefined) : "Pilih tanggal mulai." };
    setErrors(next);
    if (next.title || next.start) return;
    setBusy(true);
    try { await api("/api/v1/admin/calendar-events", { method: "POST", body: { title: title.trim(), kind, startsOn, ...(endsOn ? { endsOn } : {}) } }); setTitle(""); setStartsOn(""); setEndsOn(""); reload(); } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };
  const remove = async (e: Event) => {
    if (!window.confirm(`Hapus "${e.title}"?`)) return;
    try { await api(`/api/v1/admin/calendar-events/${e.id}`, { method: "DELETE" }); reload(); } catch (err) { setErrors({ form: (err as ApiError).message }); }
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Kalender akademik" description="Kegiatan yang tampil untuk semua pengguna." />
      <Section title="Tambah kegiatan">
        <form noValidate onSubmit={create} className="grid max-w-3xl gap-4 sm:grid-cols-2">
          <Field id="cal-title" label="Judul" error={errors.title}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <label className="flex flex-col gap-1.5 text-label font-semibold">Jenis
            <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal">{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <Field id="cal-start" label="Mulai" error={errors.start}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />}</Field>
          <Field id="cal-end" label="Selesai" optional>{(a) => <TextInput id={a.id} type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />}</Field>
          {errors.form && <p role="alert" className="text-caption font-semibold text-danger sm:col-span-2">{errors.form}</p>}
          <div><Button type="submit" disabled={busy}>{busy ? "Menyimpan…" : "Tambah kegiatan"}</Button></div>
        </form>
      </Section>
      <Section title="Daftar kegiatan">
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada kegiatan.</Empty> : (
            <ul className="flex flex-col gap-2">
              {data?.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
                  <span className="text-label"><span className="font-semibold">{e.title}</span> <span className="text-muted">· {KINDS.find(([v]) => v === e.kind)?.[1] ?? e.kind}</span></span>
                  <span className="flex items-center gap-3 text-label"><span className="tabular text-muted">{e.startsOn}{e.endsOn ? ` – ${e.endsOn}` : ""}</span><Button variant="tertiary" size="sm" onClick={() => remove(e)} aria-label={`Hapus ${e.title}`}>Hapus</Button></span>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Section>
    </div>
  );
}
