import { Link, useParams } from "@/lib/router";
import { ChevronRight, ClipboardX } from "lucide-react";
import { Alert, EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { TaskStatusBadge } from "../../components/tasks/taskUi";
import { useOwnedTask } from "../../components/tasks/useOwnedTasks";
import { SubmissionPanel } from "../../components/tasks/SubmissionPanel";
import { relative, shortDate, plainDate, time } from "../../lib/format";

export default function TaskDetail() {
  const { id = "" } = useParams();
  return <OwnedTaskDetail id={id} />;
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
