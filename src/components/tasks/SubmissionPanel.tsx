import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "../../lib/staff-api";
import { Alert, Badge, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import { Field, TextArea } from "../ui/forms";

interface Submission { body: string; submittedAt: string; late: boolean; score: number | null; feedback: string | null; gradedAt: string | null }

type State = { kind: "loading" } | { kind: "unsupported" } | { kind: "error"; message: string } | { kind: "ready"; submission: Submission | null };

/** Online answer for tasks that come from a lecturer's assignment. Legacy tasks without an assignment show the fallback. */
export function SubmissionPanel({ taskId, points, fallback }: { taskId: string; points?: number | null; fallback: React.ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api<Submission | null>(`/api/v1/tasks/${taskId}/submission`)
      .then(({ data }) => { if (live) { setState({ kind: "ready", submission: data }); setText(data?.body ?? ""); } })
      .catch((e: ApiError) => { if (live) setState(e.status === 404 ? { kind: "unsupported" } : { kind: "error", message: e.message }); });
    return () => { live = false; };
  }, [taskId]);

  if (state.kind === "loading") return <SkeletonList rows={2} label="Memuat pengumpulan" />;
  if (state.kind === "unsupported") return <>{fallback}</>;
  if (state.kind === "error") return <Alert tone="error" title="Pengumpulan belum dapat dimuat">{state.message}</Alert>;

  const { submission } = state;
  const graded = Boolean(submission?.gradedAt);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!text.trim()) { setError("Isi jawaban terlebih dahulu."); return; }
    setBusy(true);
    try {
      const { data } = await api<Submission>(`/api/v1/tasks/${taskId}/submission`, { method: "PUT", body: { body: text.trim() } });
      setState({ kind: "ready", submission: data });
    } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby="work-h" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <h2 id="work-h" className="text-h2 font-bold">Pekerjaan Anda</h2>
      {submission && (
        <p className="flex flex-wrap items-center gap-2 text-label">
          <Badge tone={submission.late ? "warning" : "success"}>{submission.late ? "Terlambat" : "Terkumpul"}</Badge>
          <span className="text-muted">{new Date(submission.submittedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</span>
        </p>
      )}
      {graded && submission && (
        <Alert tone="success" title={`Nilai: ${submission.score}${points ? ` / ${points}` : ""}`}>{submission.feedback || "Tidak ada masukan tertulis."}</Alert>
      )}
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <Field id="work-body" label="Jawaban" error={error}>
          {(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} disabled={graded} maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        {graded ? <p className="text-caption text-muted">Tugas sudah dinilai dan tidak dapat diubah.</p> : <Button type="submit" disabled={busy}>{busy ? "Mengirim…" : submission ? "Perbarui jawaban" : "Kumpulkan"}</Button>}
      </form>
    </section>
  );
}
