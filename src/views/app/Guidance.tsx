import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader, Tabs } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextArea, TextInput } from "../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../components/staff/StaffUi";

interface Consultation { id: string; topic: string; message: string; status: "requested" | "scheduled" | "completed" | "cancelled"; scheduledAt: string | null; advisorNote: string | null; createdAt: string; advisorName: string | null }
interface Project { id: string; title: string; abstract: string; status: "proposed" | "approved" | "completed" | "rejected"; decisionNote: string | null; supervisorName: string | null; logs: { id: string; entryDate: string; summary: string; authorRole: "student" | "supervisor" }[] }

const C_LABEL = { requested: "Menunggu", scheduled: "Terjadwal", completed: "Selesai", cancelled: "Dibatalkan" } as const;
const P_LABEL = { proposed: "Diusulkan", approved: "Disetujui", completed: "Selesai", rejected: "Ditolak" } as const;

function Consultations() {
  const { data, loading, error, reload } = useApi<Consultation[]>("/api/v1/academic/consultations");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ topic?: string; message?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const request = async (event: FormEvent) => {
    event.preventDefault();
    const next = { topic: topic.trim().length >= 3 ? undefined : "Topik minimal 3 karakter.", message: message.trim().length >= 10 ? undefined : "Pesan minimal 10 karakter." };
    setErrors(next);
    if (next.topic || next.message) return;
    setBusy(true);
    try { await api("/api/v1/academic/consultations", { method: "POST", body: { topic: topic.trim(), message: message.trim() } }); setTopic(""); setMessage(""); reload(); } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };
  const cancel = async (id: string) => { try { await api(`/api/v1/academic/consultations/${id}/cancel`, { method: "POST" }); reload(); } catch (e) { setErrors({ form: (e as ApiError).message }); } };

  return (
    <div className="flex flex-col gap-8">
      <Section title="Ajukan konsultasi" description="Konsultasi dikirim ke dosen pembimbing akademik Anda.">
        <form noValidate onSubmit={request} className="flex max-w-xl flex-col gap-4">
          <Field id="con-topic" label="Topik" error={errors.topic}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={150} value={topic} onChange={(e) => setTopic(e.target.value)} />}</Field>
          <Field id="con-msg" label="Pesan" error={errors.message}>{(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />}</Field>
          {errors.form && <Alert tone="error" title="Belum dapat mengajukan">{errors.form}</Alert>}
          <Button type="submit" disabled={busy}>{busy ? "Mengirim…" : "Kirim"}</Button>
        </form>
      </Section>
      <Section title="Riwayat konsultasi">
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada konsultasi.</Empty> : (
            <ul className="flex flex-col gap-3">
              {data?.map((c) => (
                <li key={c.id} className="rounded-lg border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold">{c.topic}</h3>
                    <Badge tone={c.status === "completed" ? "success" : c.status === "cancelled" ? "neutral" : c.status === "scheduled" ? "info" : "warning"}>{C_LABEL[c.status]}</Badge>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-label">{c.message}</p>
                  {c.scheduledAt && <p className="mt-2 text-label font-semibold">Jadwal: {formatDateTime(c.scheduledAt)}</p>}
                  {c.advisorNote && <p className="mt-1 text-label text-muted">Catatan dosen: {c.advisorNote}</p>}
                  <p className="mt-2 text-caption text-muted">{c.advisorName ?? "Dosen PA"} · {formatDateTime(c.createdAt)}</p>
                  {(c.status === "requested" || c.status === "scheduled") && <div className="mt-2"><Button variant="tertiary" size="sm" onClick={() => cancel(c.id)}>Batalkan</Button></div>}
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Section>
    </div>
  );
}

function FinalProject() {
  const { data, loading, error, reload } = useApi<Project | null>("/api/v1/academic/final-project");
  const [title, setTitle] = useState("");
  const [abstract, setAbstract] = useState("");
  const [log, setLog] = useState("");
  const [errors, setErrors] = useState<{ title?: string; abstract?: string; log?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const propose = async (event: FormEvent) => {
    event.preventDefault();
    const next = { title: title.trim().length >= 5 ? undefined : "Judul minimal 5 karakter.", abstract: abstract.trim().length >= 30 ? undefined : "Abstrak minimal 30 karakter." };
    setErrors(next);
    if (next.title || next.abstract) return;
    setBusy(true);
    try { await api("/api/v1/academic/final-project", { method: "POST", body: { title: title.trim(), abstract: abstract.trim() } }); reload(); } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };
  const addLog = async (event: FormEvent) => {
    event.preventDefault();
    if (log.trim().length < 5) { setErrors({ log: "Catatan minimal 5 karakter." }); return; }
    setBusy(true);
    try { await api("/api/v1/academic/final-project/logs", { method: "POST", body: { summary: log.trim() } }); setLog(""); setErrors({}); reload(); } catch (e) { setErrors({ log: (e as ApiError).message }); } finally { setBusy(false); }
  };

  return (
    <Async loading={loading} error={error} onRetry={reload}>
      {data && data.status !== "rejected" ? (
        <div className="flex flex-col gap-6">
          <Section title={data.title}>
            <p className="flex flex-wrap items-center gap-2 text-label"><Badge tone={data.status === "approved" ? "success" : data.status === "completed" ? "success" : "warning"}>{P_LABEL[data.status]}</Badge><span className="text-muted">Pembimbing: {data.supervisorName ?? "belum ditetapkan"}</span></p>
            <p className="max-w-[70ch] whitespace-pre-line text-label">{data.abstract}</p>
            {data.decisionNote && <Alert tone="info" title="Catatan pembimbing">{data.decisionNote}</Alert>}
          </Section>
          <Section title="Catatan bimbingan">
            {data.logs.length === 0 ? <Empty>Belum ada catatan.</Empty> : (
              <ol className="flex flex-col gap-2">{data.logs.map((l) => <li key={l.id} className="rounded-lg border border-line bg-surface p-3 text-label"><span className="text-caption text-muted">{l.entryDate} · {l.authorRole === "supervisor" ? "Pembimbing" : "Anda"}</span><p className="whitespace-pre-line">{l.summary}</p></li>)}</ol>
            )}
            {data.status === "approved" && (
              <form noValidate onSubmit={addLog} className="flex max-w-xl flex-col gap-3">
                <Field id="log" label="Tambah catatan bimbingan" error={errors.log}>{(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={3000} value={log} onChange={(e) => setLog(e.target.value)} />}</Field>
                <div><Button type="submit" disabled={busy}>Simpan catatan</Button></div>
              </form>
            )}
          </Section>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {data?.status === "rejected" && <Alert tone="warning" title="Usulan ditolak">{data.decisionNote ?? "Perbaiki usulan Anda lalu ajukan kembali."}</Alert>}
          <Section title="Ajukan usulan tugas akhir" description="Pembimbing awal adalah dosen PA Anda.">
            <form noValidate onSubmit={propose} className="flex max-w-xl flex-col gap-4">
              <Field id="fp-title" label="Judul" error={errors.title}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
              <Field id="fp-abs" label="Abstrak" error={errors.abstract}>{(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={4000} value={abstract} onChange={(e) => setAbstract(e.target.value)} />}</Field>
              {errors.form && <Alert tone="error" title="Usulan belum terkirim">{errors.form}</Alert>}
              <Button type="submit" disabled={busy}>{busy ? "Mengirim…" : "Ajukan usulan"}</Button>
            </form>
          </Section>
        </div>
      )}
    </Async>
  );
}

export default function Guidance() {
  useDocumentTitle("Bimbingan");
  const [tab, setTab] = useState<"konsultasi" | "tugas-akhir">("konsultasi");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Bimbingan akademik" description="Konsultasi dengan dosen PA dan pemantauan tugas akhir." />
      <Tabs label="Bimbingan" value={tab} onChange={setTab} tabs={[{ value: "konsultasi", label: "Konsultasi" }, { value: "tugas-akhir", label: "Tugas akhir" }]}>
        {tab === "konsultasi" ? <Consultations /> : <FinalProject />}
      </Tabs>
    </div>
  );
}
