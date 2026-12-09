import { useEffect, useState, type FormEvent } from "react";
import { Paperclip, X } from "lucide-react";
import { api, ApiError, formatBytes, openMediaFile, uploadMedia } from "../../lib/staff-api";
import { Alert, Badge, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import { Field, TextArea } from "../ui/forms";

interface Attachment { id: string; name: string; size: number }
const MAX_ATTACHMENTS = 3;
interface Submission { attachments: Attachment[]; body: string; submittedAt: string; late: boolean; score: number | null; feedback: string | null; gradedAt: string | null }

type State = { kind: "loading" } | { kind: "unsupported" } | { kind: "error"; message: string } | { kind: "ready"; submission: Submission | null };

/** Online answer for tasks that come from a lecturer's assignment. Legacy tasks without an assignment show the fallback. */
export function SubmissionPanel({ taskId, points, fallback }: { taskId: string; points?: number | null; fallback: React.ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let live = true;
    api<Submission | null>(`/api/v1/tasks/${taskId}/submission`)
      .then(({ data }) => { if (live) { setState({ kind: "ready", submission: data }); setText(data?.body ?? ""); setFiles(data?.attachments ?? []); } })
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
      const { data } = await api<Submission>(`/api/v1/tasks/${taskId}/submission`, { method: "PUT", body: { body: text.trim(), attachmentIds: files.map((f) => f.id) } });
      setState({ kind: "ready", submission: data }); setFiles(data.attachments);
    } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  const attach = async (picked: File | undefined) => {
    if (!picked) return;
    setError(""); setUploading(true);
    try { const { data } = await uploadMedia<Attachment>(picked, "submission"); setFiles((current) => [...current, data]); } catch (e) { setError((e as ApiError).message); } finally { setUploading(false); }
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
        <div className="flex flex-col gap-2">
          <p className="text-label font-semibold">Lampiran <span className="font-normal text-muted">(opsional, maksimal {MAX_ATTACHMENTS} berkas, 4 MB per berkas)</span></p>
          {files.length > 0 && (
            <ul className="flex flex-col gap-1" aria-label="Lampiran">
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-2 rounded-md bg-subtle px-3 py-2 text-label">
                  <Paperclip aria-hidden className="size-4 shrink-0" />
                  <button type="button" className="min-w-0 flex-1 truncate text-left underline-offset-2 hover:underline" onClick={() => openMediaFile(f.id).catch((e: ApiError) => setError(e.message))}>{f.name}</button>
                  <span className="shrink-0 text-caption text-muted">{formatBytes(f.size)}</span>
                  {!graded && <button type="button" aria-label={`Lepas ${f.name}`} className="inline-flex size-8 items-center justify-center rounded-md hover:bg-line" onClick={() => setFiles((c) => c.filter((x) => x.id !== f.id))}><X aria-hidden className="size-4" /></button>}
                </li>
              ))}
            </ul>
          )}
          {!graded && files.length < MAX_ATTACHMENTS && (
            <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-md border border-control px-3 text-label font-semibold hover:bg-subtle focus-within:outline focus-within:outline-2">
              <Paperclip aria-hidden className="size-4" />{uploading ? "Mengunggah…" : "Tambah lampiran"}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt" className="sr-only" disabled={uploading} onChange={(e) => { void attach(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          )}
        </div>
        {graded ? <p className="text-caption text-muted">Tugas sudah dinilai dan tidak dapat diubah.</p> : <Button type="submit" disabled={busy || uploading}>{busy ? "Mengirim…" : submission ? "Perbarui jawaban" : "Kumpulkan"}</Button>}
      </form>
    </section>
  );
}
