import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../../lib/staff-api";
import { Alert, Badge } from "../../../components/ui/display";
import { Button } from "../../../components/ui/Button";
import { Checkbox, Field, TextArea, TextInput } from "../../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../../components/staff/StaffUi";

interface Summary { id: string; title: string; instructions: string; points: number | null; dueAt: string | null; allowLate: boolean; enrolled: number; submitted: number; graded: number }
interface Submission { body: string; submittedAt: string; late: boolean; score: number | null; feedback: string | null; gradedAt: string | null }
interface Detail { assignment: Summary; entries: { student: { id: string; name: string; npm: string | null }; submission: Submission | null }[] }

function GradeRow({ assignmentId, points, entry, onSaved }: { assignmentId: string; points: number | null; entry: Detail["entries"][number]; onSaved: () => void }) {
  const [score, setScore] = useState(entry.submission?.score?.toString() ?? "");
  const [feedback, setFeedback] = useState(entry.submission?.feedback ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sub = entry.submission;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const value = Number(score);
    if (score.trim() === "" || Number.isNaN(value) || value < 0 || (points !== null && value > points)) { setError(points !== null ? `Nilai 0 sampai ${points}.` : "Isi nilai yang valid."); return; }
    setBusy(true);
    try { await api(`/api/v1/lecturer/assignments/${assignmentId}/submissions/${entry.student.id}/grade`, { method: "PUT", body: { score: value, feedback: feedback.trim() || undefined } }); onSaved(); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{entry.student.name} <span className="tabular text-caption font-normal text-muted">{entry.student.npm ?? ""}</span></span>
        {!sub ? <Badge tone="neutral">Belum mengumpulkan</Badge> : sub.gradedAt ? <Badge tone="success">Dinilai</Badge> : <Badge tone={sub.late ? "warning" : "info"}>{sub.late ? "Terlambat" : "Menunggu nilai"}</Badge>}
      </div>
      {sub && (
        <>
          <p className="mt-2 whitespace-pre-line rounded-md bg-subtle p-3 text-label">{sub.body}</p>
          <p className="mt-1 text-caption text-muted">Dikumpulkan {formatDateTime(sub.submittedAt)}</p>
          <form noValidate onSubmit={save} className="mt-3 flex flex-wrap items-end gap-3">
            <div className="w-28"><Field id={`score-${entry.student.id}`} label={`Nilai${points ? ` (/${points})` : ""}`} error={error}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="decimal" value={score} onChange={(e) => setScore(e.target.value)} />}</Field></div>
            <div className="min-w-48 flex-1"><Field id={`fb-${entry.student.id}`} label="Masukan" optional>{(a) => <TextInput id={a.id} maxLength={3000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />}</Field></div>
            <Button type="submit" disabled={busy}>{sub.gradedAt ? "Perbarui nilai" : "Simpan nilai"}</Button>
          </form>
        </>
      )}
    </li>
  );
}

function AssignmentDetail({ assignmentId, onChanged, onDeleted }: { assignmentId: string; onChanged: () => void; onDeleted: () => void }) {
  const { data, loading, error, reload } = useApi<Detail>(`/api/v1/lecturer/assignments/${assignmentId}`);
  const [message, setMessage] = useState("");
  const remove = async () => {
    if (!window.confirm("Hapus tugas ini beserta semua pengumpulan?")) return;
    try { await api(`/api/v1/lecturer/assignments/${assignmentId}`, { method: "DELETE" }); onDeleted(); } catch (e) { setMessage((e as ApiError).message); }
  };
  return (
    <Async loading={loading && !data} error={error} onRetry={reload}>
      {data && (
        <div className="flex flex-col gap-4 rounded-lg border border-line p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-[70ch] whitespace-pre-line text-label">{data.assignment.instructions}</p>
            <Button variant="tertiary" size="sm" onClick={remove}>Hapus tugas</Button>
          </div>
          {message && <Alert tone="error" title="Gagal">{message}</Alert>}
          <ul className="flex flex-col gap-3">
            {data.entries.map((e) => <GradeRow key={e.student.id + (e.submission?.gradedAt ?? "")} assignmentId={assignmentId} points={data.assignment.points} entry={e} onSaved={() => { reload(); onChanged(); }} />)}
          </ul>
          {data.entries.length === 0 && <Empty>Belum ada peserta di kelas ini.</Empty>}
        </div>
      )}
    </Async>
  );
}

export function AssignmentsTab({ offeringId }: { offeringId: string }) {
  const { data, loading, error, reload } = useApi<Summary[]>(`/api/v1/lecturer/offerings/${offeringId}/assignments`);
  const [selected, setSelected] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [points, setPoints] = useState("100");
  const [due, setDue] = useState("");
  const [allowLate, setAllowLate] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; instructions?: string; points?: string; due?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const pts = points.trim() === "" ? null : Number(points);
    const next = {
      title: title.trim().length >= 3 ? undefined : "Judul minimal 3 karakter.",
      instructions: instructions.trim().length >= 5 ? undefined : "Instruksi minimal 5 karakter.",
      points: pts === null || (Number.isInteger(pts) && pts >= 1 && pts <= 1000) ? undefined : "Poin 1 sampai 1000.",
      due: due && new Date(due) <= new Date() ? "Tenggat harus di masa depan." : undefined,
    };
    setErrors(next);
    if (next.title || next.instructions || next.points || next.due) return;
    setBusy(true);
    try {
      await api(`/api/v1/lecturer/offerings/${offeringId}/assignments`, { method: "POST", body: { title: title.trim(), instructions: instructions.trim(), points: pts, dueAt: due ? new Date(due).toISOString() : null, allowLate } });
      setTitle(""); setInstructions(""); setDue(""); reload();
    } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col gap-8">
      <Section title="Tugas baru" description="Semua peserta menerima tugas dan notifikasi. Peserta yang bergabung kemudian juga menerimanya.">
        <form noValidate onSubmit={create} className="flex max-w-xl flex-col gap-4">
          <Field id="as-title" label="Judul" error={errors.title}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Field id="as-ins" label="Instruksi" error={errors.instructions}>{(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={10000} value={instructions} onChange={(e) => setInstructions(e.target.value)} />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="as-points" label="Poin maksimum" error={errors.points}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value)} />}</Field>
            <Field id="as-due" label="Tenggat" optional error={errors.due}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
          </div>
          <Checkbox checked={allowLate} onChange={setAllowLate} label="Izinkan pengumpulan terlambat" />
          {errors.form && <Alert tone="error" title="Gagal membuat tugas">{errors.form}</Alert>}
          <Button type="submit" disabled={busy}>{busy ? "Membuat…" : "Buat tugas"}</Button>
        </form>
      </Section>
      <Section title="Daftar tugas">
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada tugas.</Empty> : (
            <ul className="flex flex-col gap-2">
              {data?.map((a) => (
                <li key={a.id}>
                  <button type="button" aria-expanded={selected === a.id} onClick={() => setSelected(selected === a.id ? null : a.id)} className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-left hover:bg-subtle">
                    <span className="font-semibold">{a.title}</span>
                    <span className="text-caption text-muted">{a.dueAt ? `Tenggat ${formatDateTime(a.dueAt)}` : "Tanpa tenggat"}</span>
                    <span className="tabular text-label">{a.submitted}/{a.enrolled} terkumpul · {a.graded} dinilai</span>
                  </button>
                  {selected === a.id && <div className="mt-2"><AssignmentDetail assignmentId={a.id} onChanged={reload} onDeleted={() => { setSelected(null); reload(); }} /></div>}
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Section>
    </div>
  );
}
