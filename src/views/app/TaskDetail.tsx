import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "@/lib/router";
import { ChevronRight, ClipboardX, FilePlus2, FileText, Link2, Lock, Plus, Send, Upload, Undo2, CheckCircle2 } from "lucide-react";
import { Alert, AttachmentRow, Avatar, Card, DemoTag, EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { Button, ButtonLink } from "../../components/ui/Button";
import { Checkbox, TextArea } from "../../components/ui/forms";
import { Dialog } from "../../components/ui/overlay";
import { useResetView } from "../../components/classes/classUi";
import { updateTask, useTask, type StoredTask } from "../../components/tasks/taskStore";
import { TaskStatusBadge, isBlocked } from "../../components/tasks/taskUi";
import { useOwnedTask } from "../../components/tasks/useOwnedTasks";
import { SubmissionPanel } from "../../components/tasks/SubmissionPanel";
import { courseById, media, type Attachment, type Comment } from "../../lib/fixtures";
import { DEMO_NOW, relative, shortDate, plainDate, time } from "../../lib/format";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";

const BLOCKED = "Tenggat sudah lewat; aturan pengumpulan terlambat belum diputuskan";
const OFFLINE = "Perlu koneksi internet";

interface Upload { id: string; name: string; kind: Attachment["kind"]; size?: string; progress: number; status: "uploading" | "failed" }
const makeUploadId = (fileId: string) => `${fileId}-${Date.now()}`;

export default function TaskDetail() {
  const { id = "" } = useParams();
  const { demoMode } = useDemo();
  return demoMode ? <DemoTaskDetail id={id} /> : <OwnedTaskDetail id={id} />;
}

function DemoTaskDetail({ id }: { id: string }) {
  const task = useTask(id);
  const view = useViewState();
  const resetView = useResetView();
  const [preview, setPreview] = useState<Attachment>();

  if (!task)
    return (
      <>
        <PageHeader title="Tugas tidak ditemukan" />
        <EmptyState icon={<ClipboardX />} title="Tugas tidak ditemukan" action={<ButtonLink to="/app/tugas" variant="secondary">Kembali ke daftar tugas</ButtonLink>}>
          Tautan ini mengarah ke tugas yang tidak ada di data contoh, atau tugas sudah dihapus dosen.
        </EmptyState>
      </>
    );

  const course = courseById(task.courseId);
  const header = (
    <>
      {course && (
        <Link to={`/app/kelas/${course.id}`} className="mb-1 inline-flex min-h-11 items-center gap-1 rounded-md text-label font-semibold text-primary hover:underline">
          {course.code} · {course.title}<ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
      <PageHeader title={task.title} />
    </>
  );
  if (view === "loading") return <>{header}<SkeletonList rows={3} label="Memuat tugas" /></>;
  if (view === "error") return <>{header}<ErrorState title="Detail tugas belum dapat dimuat" onRetry={resetView} /></>;

  const meta = [course?.instructor ?? "Dosen", `Diposting ${shortDate(task.postedAt)}`, task.category, task.points !== undefined ? `${task.points} poin` : "Tanpa poin"];
  return (
    <>
      {header}
      <div className="-mt-3 mb-6 flex flex-col gap-2">
        <p className="text-label text-muted [overflow-wrap:anywhere]">{meta.join(" · ")}</p>
        <p className="text-label font-semibold tabular">
          {task.dueAt ? <>Tenggat {plainDate(task.dueAt)}, {time(task.dueAt)} WIB <span className="font-normal text-muted">({relative(task.dueAt)})</span></> : "Tanpa tenggat"}
        </p>
        <div className="flex flex-wrap items-center gap-2"><TaskStatusBadge task={task} /><DemoTag>{task.source}</DemoTag></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="ins-h">
            <h2 id="ins-h" className="mb-2 text-h2 font-bold">Instruksi</h2>
            <p className="max-w-[70ch] text-body whitespace-pre-line">{task.instructions}</p>
          </section>
          <section aria-labelledby="att-h">
            <h2 id="att-h" className="mb-3 text-h2 font-bold">Lampiran</h2>
            {task.attachments.length ? (
              <ul className="grid gap-2 md:grid-cols-2">
                {task.attachments.map((a) => <li key={a.id} className="min-w-0"><AttachmentRow name={a.name} kind={a.kind} size={a.size} onOpen={() => setPreview(a)} /></li>)}
              </ul>
            ) : <p className="text-label text-muted">Dosen tidak melampirkan berkas.</p>}
          </section>
          <Comments task={task} kind="class" />
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24">
          <YourWork task={task} />
          <Comments task={task} kind="private" />
        </div>
      </div>

      <Dialog open={!!preview} onClose={() => setPreview(undefined)} title="Pratinjau berkas contoh" size="lg" footer={<Button onClick={() => setPreview(undefined)}>Tutup</Button>}>
        {preview && (
          <div className="flex flex-col gap-3">
            <p className="text-label font-semibold [overflow-wrap:anywhere]">{preview.name}</p>
            <div className="flex aspect-[4/3] max-h-[50dvh] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-control bg-subtle p-6 text-center">
              {preview.kind === "link" ? <Link2 aria-hidden className="size-10 text-muted" /> : <FileText aria-hidden className="size-10 text-muted" />}
              <p className="max-w-[40ch] text-label text-muted">
                {preview.kind === "link" ? "Tautan contoh tidak membuka situs sungguhan." : "Isi berkas tidak tersedia di prototipe. Ini hanya penanda posisi pratinjau."}
              </p>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}

function OwnedTaskDetail({ id }: { id: string }) {
  const owned = useOwnedTask(id);
  const now = new Date();

  if (owned.status === "loading") return <><PageHeader title="Tugas" /><SkeletonList rows={3} label="Memuat tugas" /></>;
  if (owned.status === "missing") return (
    <>
      <PageHeader title="Tugas tidak ditemukan" />
      <EmptyState icon={<ClipboardX />} title="Tugas tidak ditemukan" action={<ButtonLink to="/app/tugas" variant="secondary">Kembali ke daftar tugas</ButtonLink>}>
        Tugas ini tidak tersedia untuk akun Anda atau sudah dihapus.
      </EmptyState>
    </>
  );
  if (owned.status !== "ready" || !owned.task) return <>
    <PageHeader title="Tugas" />
    <ErrorState title={owned.error || "Detail tugas belum dapat dimuat"} onRetry={owned.refresh} />
  </>;

  const task = owned.task;
  const course = owned.course;
  const meta = [...(course ? [] : ["Mata kuliah"]), `Diposting ${shortDate(task.postedAt)}`, task.category, task.points !== undefined ? `${task.points} poin` : "Tanpa poin"];
  return (
    <>
      {course && <Link to={`/app/kelas/${course.id}`} className="mb-1 inline-flex min-h-11 items-center gap-1 rounded-md text-label font-semibold text-primary hover:underline">{course.code} · {course.title}<ChevronRight aria-hidden className="size-4" /></Link>}
      <PageHeader title={task.title} />
      <div className="-mt-3 mb-6 flex flex-col gap-2">
        <p className="text-label text-muted [overflow-wrap:anywhere]">{meta.join(" · ")}</p>
        <p className="text-label font-semibold tabular">
          {task.dueAt ? <>Tenggat {plainDate(task.dueAt)}, {time(task.dueAt)} WIB <span className="font-normal text-muted">({relative(task.dueAt, now)})</span></> : "Tanpa tenggat"}
        </p>
        <div className="flex flex-wrap items-center gap-2"><TaskStatusBadge task={task} now={now} /><span className="text-caption text-muted">Sumber: {task.source}</span></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] lg:items-start lg:gap-8">
        <section aria-labelledby="ins-h">
          <h2 id="ins-h" className="mb-2 text-h2 font-bold">Instruksi</h2>
          <p className="max-w-[70ch] text-body whitespace-pre-line">{task.instructions}</p>
        </section>
        <SubmissionPanel taskId={task.id} points={task.points} fallback={
          <Alert tone="info" title="Tugas ini tidak menerima pengumpulan online">
            Tugas ini berasal dari sumber lain. Kumpulkan melalui sumbernya; CampusOS hanya menampilkan informasinya.
          </Alert>
        } />
      </div>
    </>
  );
}

function YourWork({ task }: { task: StoredTask }) {
  const { online, toast } = useDemo();
  const mock = useMockAction();
  const [sheet, setSheet] = useState<"closed" | "options" | "files" | "other">("closed");
  const [failNext, setFailNext] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmError, setConfirmError] = useState<string>();
  const [undoing, setUndoing] = useState(false);
  const timers = useRef<number[]>([]);
  const onlineRef = useRef(online);
  useEffect(() => { onlineRef.current = online; }, [online]);
  useEffect(() => () => timers.current.forEach(clearInterval), []);

  const done = task.status === "done";
  const blocked = isBlocked(task);
  const uploading = uploads.some((u) => u.status === "uploading");
  const reason = blocked ? BLOCKED : !online ? OFFLINE : undefined;
  const setU = (uid: string, patch: Partial<Upload>) => setUploads((l) => l.map((u) => (u.id === uid ? { ...u, ...patch } : u)));

  const startUpload = (f: (typeof media)[number]) => {
    setSheet("closed");
    const uid = makeUploadId(f.id);
    const fail = failNext;
    setUploads((l) => [...l, { id: uid, name: f.name, kind: f.kind, size: f.size, progress: 0, status: "uploading" }]);
    let p = 0;
    const timer = window.setInterval(() => {
      p += 20;
      // Never queue: a lost connection or simulated failure ends the upload with an error.
      if (!onlineRef.current || (fail && p >= 60)) {
        clearInterval(timer);
        setU(uid, { status: "failed", progress: p });
        toast(onlineRef.current ? "Berkas gagal diunggah (simulasi)" : "Unggahan gagal karena perangkat offline", "error");
      } else if (p >= 100) {
        clearInterval(timer);
        setUploads((l) => l.filter((u) => u.id !== uid));
        updateTask(task.id, (t) => ({ work: [...t.work, { id: uid, name: f.name, kind: f.kind, size: f.size }] }));
        toast("Berkas ditambahkan (demo)", "success");
      } else setU(uid, { progress: p });
    }, 300);
    timers.current.push(timer);
  };

  const markDone = async () => {
    setBusy(true); setConfirmError(undefined);
    try {
      await mock(null);
      updateTask(task.id, () => ({ status: "done" }));
      setConfirm(false);
      toast("Tugas ditandai selesai (demo)", "success");
    } catch {
      setConfirmError(onlineRef.current ? "Status belum dapat disimpan. Coba lagi." : "Anda sedang offline. Hubungkan kembali lalu coba lagi.");
    } finally { setBusy(false); }
  };

  const undo = async () => {
    setUndoing(true);
    try {
      await mock(null);
      updateTask(task.id, (t) => ({ status: t.dueAt && t.dueAt < DEMO_NOW ? "not-submitted" : "assigned" }));
      toast("Tanda selesai dibatalkan (demo)", "success");
    } catch { toast("Belum dapat membatalkan. Periksa koneksi lalu coba lagi.", "error"); }
    finally { setUndoing(false); }
  };

  const failed = uploads.some((u) => u.status === "failed");
  return (
    <Card className="p-4 md:p-5" aria-labelledby="work-h">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="work-h" className="text-h2 font-bold">Tugas Anda</h2>
        <TaskStatusBadge task={task} />
      </div>

      {(task.work.length > 0 || uploads.length > 0) && (
        <ul className="mb-3 flex flex-col gap-2" aria-label="Lampiran Anda">
          {task.work.map((a) => (
            <li key={a.id}><AttachmentRow name={a.name} kind={a.kind} size={a.size}
              onRemove={done ? undefined : () => { updateTask(task.id, (t) => ({ work: t.work.filter((w) => w.id !== a.id) })); toast("Lampiran dihapus (demo)"); }} /></li>
          ))}
          {uploads.map((u) => (
            <li key={u.id}><AttachmentRow name={u.name} kind={u.kind} size={u.size} status={u.status} progress={u.progress}
              onRemove={u.status === "failed" ? () => setUploads((l) => l.filter((x) => x.id !== u.id)) : undefined} /></li>
          ))}
        </ul>
      )}
      {failed && <div className="mb-3"><Alert tone="error" title="Berkas gagal diunggah" urgent>Tidak ada yang tersimpan. Hapus berkas yang gagal lalu unggah lagi.</Alert></div>}

      {done ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-start gap-2 text-label"><CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />Ditandai selesai (demo). {task.work.length ? "" : "Tanpa lampiran."}</p>
          <Button variant="secondary" loading={undoing} disabled={!!reason} disabledReason={reason} icon={<Undo2 aria-hidden className="size-4" />} onClick={undo}>
            Batalkan tanda selesai
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Button variant="secondary" disabled={blocked} disabledReason={blocked ? BLOCKED : undefined} icon={<Plus aria-hidden className="size-4" />} onClick={() => setSheet("options")}>
            Tambah atau buat
          </Button>
          <Button disabled={!!reason || uploading} disabledReason={reason ?? (uploading ? "Tunggu sampai unggahan selesai" : undefined)} onClick={() => { setConfirmError(undefined); setConfirm(true); }}>
            Tandai sebagai selesai
          </Button>
        </div>
      )}
      {blocked && !done && (
        <p className="mt-3 flex items-start gap-2 rounded-md bg-subtle p-3 text-caption"><Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />Tenggat sudah lewat. Hubungi dosen bila perlu; aturan pengumpulan terlambat belum diputuskan.</p>
      )}
      {!task.dueAt && <p className="mt-3 text-caption text-muted">Tugas ini tidak memiliki tenggat, jadi tidak pernah dianggap terlambat.</p>}
      <p className="mt-3 text-caption text-muted">Tanda selesai hanya status di prototipe, bukan pengumpulan resmi ke sistem kampus.</p>

      <Dialog open={sheet !== "closed"} onClose={() => setSheet("closed")} variant="sheet" size="sm"
        title={sheet === "files" ? "Pilih berkas contoh" : sheet === "other" ? "Belum tersedia" : "Tambah atau buat"}>
        {sheet === "options" && (
          <ul className="flex flex-col gap-1">
            <li>
              <SheetOption icon={Upload} label="Unggah berkas" hint={online ? "Pilih dari berkas contoh" : OFFLINE} disabled={!online} onClick={() => setSheet("files")} />
            </li>
            <li><SheetOption icon={Link2} label="Tautan" hint="Lampirkan alamat web" onClick={() => setSheet("other")} /></li>
            <li><SheetOption icon={FilePlus2} label="Buat dokumen" hint="Dokumen kosong baru" onClick={() => setSheet("other")} /></li>
          </ul>
        )}
        {sheet === "files" && (
          <div className="flex flex-col gap-2">
            <p className="text-label text-muted">Prototipe tidak membaca berkas dari perangkat Anda. Pilih salah satu berkas contoh.</p>
            <ul className="flex flex-col gap-1">
              {media.map((f) => <li key={f.id}><SheetOption icon={FileText} label={f.name} hint={`${f.kind.toUpperCase()} · ${f.size}`} onClick={() => startUpload(f)} /></li>)}
            </ul>
            <Checkbox checked={failNext} onChange={setFailNext} label="Simulasikan kegagalan unggah" description="Untuk mencoba tampilan error." />
          </div>
        )}
        {sheet === "other" && (
          <div className="flex flex-col gap-4">
            <p className="text-body">Menambahkan tautan atau membuat dokumen belum tersedia di prototipe. Gunakan Unggah berkas untuk mencoba alur lampiran.</p>
            <Button variant="secondary" onClick={() => setSheet("options")}>Kembali ke pilihan</Button>
          </div>
        )}
      </Dialog>

      <Dialog open={confirm} onClose={() => setConfirm(false)} busy={busy} size="sm" title="Tandai sebagai selesai?"
        description="Status tugas berubah menjadi Selesai (demo). Ini bukan pengumpulan resmi."
        footer={<>
          <Button variant="tertiary" disabled={busy} onClick={() => setConfirm(false)}>Batal</Button>
          <Button loading={busy} onClick={markDone}>Tandai selesai</Button>
        </>}>
        <div className="flex flex-col gap-3">
          <p className="text-label">{task.work.length ? `${task.work.length} lampiran akan disertakan.` : "Anda belum menambahkan lampiran. Tugas tetap dapat ditandai selesai."}</p>
          {confirmError && <Alert tone="error" title="Belum berhasil" urgent>{confirmError}</Alert>}
        </div>
      </Dialog>
    </Card>
  );
}

function SheetOption({ icon: Icon, label, hint, onClick, disabled }: { icon: typeof Upload; label: string; hint: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="flex min-h-14 w-full items-center gap-3 rounded-md px-3 py-2 text-left hover:bg-subtle disabled:opacity-60 disabled:hover:bg-transparent">
      <Icon aria-hidden className="size-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-label font-semibold [overflow-wrap:anywhere]">{label}</span>
        <span className="block text-caption text-muted">{hint}</span>
      </span>
    </button>
  );
}

function Comments({ task, kind }: { task: StoredTask; kind: "class" | "private" }) {
  const { online, toast, user } = useDemo();
  const mock = useMockAction();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const field = kind === "class" ? "classComments" : "privateComments";
  const list = task[field];
  const title = kind === "class" ? "Komentar kelas" : "Komentar pribadi";
  const hid = `${kind}-comments-h`;

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return setError("Tulis komentar terlebih dahulu.");
    setBusy(true); setError(undefined);
    try {
      await mock(null);
      const c: Comment = { id: `${kind}-${Date.now()}`, author: user?.displayName ?? "Anda", initials: user?.initials ?? "A", body: text, at: DEMO_NOW };
      updateTask(task.id, (t) => ({ [field]: [...t[field], c] }));
      setBody("");
      toast("Komentar terkirim (demo)", "success");
    } catch {
      setError("Komentar belum terkirim. Periksa koneksi lalu coba lagi.");
    } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby={hid} className={kind === "private" ? "rounded-lg border border-line bg-surface p-4 md:p-5" : ""}>
      <h2 id={hid} className="text-h2 font-bold">{title} <span className="text-label font-semibold text-muted tabular">{list.length}</span></h2>
      <p className="mb-3 text-caption text-muted">{kind === "class" ? "Terlihat oleh semua peserta kelas." : "Hanya terlihat oleh Anda dan dosen."}</p>
      {list.length > 0 ? (
        <ul className="mb-3 flex flex-col gap-3">
          {list.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar initials={c.initials} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-label"><span className="font-semibold">{c.author}</span> <span className="text-caption text-muted tabular">{shortDate(c.at)}, {time(c.at)}</span></p>
                <p className="text-body [overflow-wrap:anywhere]">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mb-3 text-label text-muted">Belum ada komentar.</p>}
      <form onSubmit={post} className="flex flex-col gap-2" noValidate>
        <label htmlFor={`${kind}-composer`} className="sr-only">{kind === "class" ? "Tambahkan komentar kelas" : "Tambahkan komentar pribadi"}</label>
        <TextArea id={`${kind}-composer`} value={body} onChange={(e) => setBody(e.target.value)} invalid={!!error} disabled={!online || busy} rows={2}
          aria-describedby={error ? `${kind}-err` : undefined}
          placeholder={online ? (kind === "class" ? "Tambahkan komentar kelas" : "Tambahkan komentar pribadi") : "Perlu koneksi internet untuk berkomentar"} />
        {error && <p id={`${kind}-err`} role="alert" className="text-caption font-semibold text-danger">{error}</p>}
        <div className="flex justify-end">
          <Button type="submit" size="sm" variant="secondary" loading={busy} disabled={!online} disabledReason={OFFLINE} icon={<Send aria-hidden className="size-4" />}>Kirim</Button>
        </div>
      </form>
    </section>
  );
}
