import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader, Tabs } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextArea, TextInput } from "../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../components/staff/StaffUi";

interface Consultation { id: string; topic: string; message: string; status: "requested" | "scheduled" | "completed" | "cancelled"; scheduledAt: string | null; student: { id: string; name: string } }
interface Project { id: string; title: string; abstract: string; status: "proposed" | "approved" | "completed" | "rejected"; decisionNote: string | null; student: { id: string; name: string }; logs: { id: string; entryDate: string; summary: string; authorRole: string }[] }

function ConsultationItem({ c, onChanged }: { c: Consultation; onChanged: () => void }) {
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const act = async (status: "scheduled" | "completed" | "cancelled") => {
    setError("");
    if (status === "scheduled" && (!when || new Date(when) <= new Date())) { setError("Pilih jadwal di masa depan."); return; }
    try { await api(`/api/v1/lecturer/consultations/${c.id}`, { method: "PATCH", body: { status, ...(status === "scheduled" ? { scheduledAt: new Date(when).toISOString() } : {}), ...(note.trim() ? { note: note.trim() } : {}) } }); onChanged(); } catch (e) { setError((e as ApiError).message); }
  };
  const open = c.status === "requested" || c.status === "scheduled";
  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{c.topic} <span className="font-normal text-muted">· {c.student.name}</span></h3><Badge tone={c.status === "requested" ? "warning" : c.status === "scheduled" ? "info" : "neutral"}>{c.status}</Badge></div>
      <p className="mt-1 whitespace-pre-line text-label">{c.message}</p>
      {c.scheduledAt && <p className="mt-1 text-label font-semibold">Jadwal: {formatDateTime(c.scheduledAt)}</p>}
      {open && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="w-56"><Field id={`when-${c.id}`} label="Jadwal">{(a) => <TextInput id={a.id} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />}</Field></div>
          <div className="min-w-48 flex-1"><Field id={`note-${c.id}`} label="Catatan" optional>{(a) => <TextInput id={a.id} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field></div>
          <Button onClick={() => act("scheduled")}>{c.status === "scheduled" ? "Jadwalkan ulang" : "Jadwalkan"}</Button>
          {c.status === "scheduled" && <Button variant="secondary" onClick={() => act("completed")}>Tandai selesai</Button>}
          <Button variant="tertiary" onClick={() => act("cancelled")}>Batalkan</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-caption font-semibold text-danger">{error}</p>}
    </li>
  );
}

function ProjectItem({ p, onChanged }: { p: Project; onChanged: () => void }) {
  const [note, setNote] = useState("");
  const [log, setLog] = useState("");
  const [error, setError] = useState("");
  const decide = async (decision: "approve" | "reject" | "complete") => {
    setError("");
    try { await api(`/api/v1/lecturer/final-projects/${p.id}/decision`, { method: "POST", body: { decision, ...(note.trim() ? { note: note.trim() } : {}) } }); onChanged(); } catch (e) { setError((e as ApiError).message); }
  };
  const addLog = async (event: FormEvent) => {
    event.preventDefault();
    if (log.trim().length < 5) { setError("Catatan minimal 5 karakter."); return; }
    try { await api(`/api/v1/lecturer/final-projects/${p.id}/logs`, { method: "POST", body: { summary: log.trim() } }); setLog(""); setError(""); onChanged(); } catch (e) { setError((e as ApiError).message); }
  };
  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{p.title} <span className="font-normal text-muted">· {p.student.name}</span></h3><Badge tone={p.status === "proposed" ? "warning" : p.status === "approved" ? "success" : "neutral"}>{p.status}</Badge></div>
      <p className="mt-1 whitespace-pre-line text-label">{p.abstract}</p>
      {(p.status === "proposed" || p.status === "approved") && (
        <div className="mt-3 flex flex-col gap-3">
          <Field id={`pn-${p.id}`} label="Catatan keputusan" optional>{(a) => <TextInput id={a.id} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
          <div className="flex flex-wrap gap-2">
            {p.status === "proposed" && <><Button onClick={() => decide("approve")}>Setujui</Button><Button variant="secondary" onClick={() => decide("reject")}>Tolak</Button></>}
            {p.status === "approved" && <Button variant="secondary" onClick={() => decide("complete")}>Tandai selesai</Button>}
          </div>
        </div>
      )}
      {p.status === "approved" && (
        <form noValidate onSubmit={addLog} className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1"><Field id={`pl-${p.id}`} label="Tambah masukan bimbingan">{(a) => <TextArea id={a.id} maxLength={3000} value={log} onChange={(e) => setLog(e.target.value)} />}</Field></div>
          <Button type="submit" variant="secondary">Simpan</Button>
        </form>
      )}
      {p.logs.length > 0 && <ul className="mt-3 flex flex-col gap-1 text-caption text-muted">{p.logs.map((l) => <li key={l.id}>{l.entryDate} · {l.authorRole}: {l.summary}</li>)}</ul>}
      {error && <p role="alert" className="mt-2 text-caption font-semibold text-danger">{error}</p>}
    </li>
  );
}

export default function StaffGuidance() {
  useDocumentTitle("Bimbingan");
  const [tab, setTab] = useState<"konsultasi" | "tugas-akhir">("konsultasi");
  const consultations = useApi<Consultation[]>("/api/v1/lecturer/consultations");
  const projects = useApi<Project[]>("/api/v1/lecturer/final-projects");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Bimbingan" description="Konsultasi mahasiswa bimbingan akademik dan tugas akhir yang Anda bimbing." />
      <Tabs label="Bimbingan" value={tab} onChange={setTab} tabs={[{ value: "konsultasi", label: "Konsultasi", count: consultations.data?.filter((c) => c.status === "requested").length }, { value: "tugas-akhir", label: "Tugas akhir", count: projects.data?.filter((p) => p.status === "proposed").length }]}>
        {tab === "konsultasi" ? (
          <Section title="Permintaan konsultasi">
            <Async loading={consultations.loading} error={consultations.error} onRetry={consultations.reload}>
              {consultations.data && consultations.data.length === 0 ? <Empty>Belum ada permintaan konsultasi.</Empty> : <ul className="flex flex-col gap-3">{consultations.data?.map((c) => <ConsultationItem key={c.id + c.status} c={c} onChanged={consultations.reload} />)}</ul>}
            </Async>
          </Section>
        ) : (
          <Section title="Tugas akhir bimbingan Anda">
            <Async loading={projects.loading} error={projects.error} onRetry={projects.reload}>
              {projects.data && projects.data.length === 0 ? <Empty>Belum ada usulan tugas akhir.</Empty> : <ul className="flex flex-col gap-3">{projects.data?.map((p) => <ProjectItem key={p.id + p.status + p.logs.length} p={p} onChanged={projects.reload} />)}</ul>}
            </Async>
          </Section>
        )}
      </Tabs>
      {consultations.error?.status === 403 && <Alert tone="info" title="Hanya dosen">Fitur bimbingan staf khusus akun dosen.</Alert>}
    </div>
  );
}
