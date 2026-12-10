import { useState } from "react";
import { useSearchParams } from "@/lib/router";
import { ClipboardCheck } from "lucide-react";
import { Accordion, EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Combobox, Segmented } from "../../components/ui/forms";
import { TaskRow, groupLabels, taskGroup, taskTab, type GroupKey, type TaskTab } from "../../components/tasks/taskUi";
import { useAppState, usePref } from "../../lib/app-state";
import { useOwnedTasks } from "../../components/tasks/useOwnedTasks";

const ORDER: GroupKey[] = ["late", "none", "this", "next", "later", "past"];
/** Classroom shows these deadline groups even when empty; the others appear only when they have rows. */
const ALWAYS: GroupKey[] = ["none", "this", "next", "later"];
const EMPTY: Record<TaskTab, string> = {
  assigned: "Tidak ada tugas yang ditugaskan",
  missing: "Tidak ada tugas yang belum diserahkan",
  done: "Belum ada tugas yang selesai",
};
const LIMIT = 4;

export default function Tasks() {
  const { user } = useAppState();
  const owned = useOwnedTasks();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = usePref<TaskTab>("cos.tasks.tab", "assigned");
  const [serverCourse, setServerCourse] = useState<{ ownerId: string; value: string }>({ ownerId: "", value: "all" });
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const all = owned.tasks;
  const now = new Date();
  const displayState = owned.status;
  const header = <PageHeader title="Tugas" description="Tugas dari semua kelas, dikelompokkan menurut tenggat." />;

  if (displayState === "loading") return <>{header}<SkeletonList rows={5} label="Memuat tugas" /></>;
  if (displayState === "error") return <>{header}<ErrorState title={owned.error || "Daftar tugas belum dapat dimuat"} onRetry={owned.refresh} /></>;

  // ?kelas= (from a class card menu) wins once; choosing in the filter stores the preference.
  const courseId = params.get("kelas") ?? (serverCourse.ownerId === user?.id ? serverCourse.value : "all");
  const setCourse = (v: string) => {
    setServerCourse({ ownerId: user?.id ?? "", value: v });
    if (params.has("kelas")) { params.delete("kelas"); setParams(params, { replace: true }); }
  };
  const scoped = all.filter((t) => courseId === "all" || t.courseId === courseId);
  const count = (k: TaskTab) => scoped.filter((t) => taskTab(t, now) === k).length;
  const rows = scoped.filter((t) => taskTab(t, now) === tab);
  const groups = ORDER.map((g) => {
    const items = rows.filter((t) => taskGroup(t, now) === g)
      .sort((a, b) => (tab === "done" ? -1 : 1) * ((a.dueAt?.getTime() ?? 0) - (b.dueAt?.getTime() ?? 0)));
    return { g, items };
  }).filter(({ g, items }) => items.length || (tab === "assigned" && ALWAYS.includes(g)));


  return (
    <div className="max-w-[900px]">
      {header}
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <Segmented label="Status tugas" value={tab} onChange={setTab} options={[
          { value: "assigned", label: "Ditugaskan", count: count("assigned") },
          { value: "missing", label: "Belum diserahkan", count: count("missing") },
          { value: "done", label: "Selesai", count: count("done") },
        ]} />
        <Combobox label="Kelas" hideLabel value={courseId} onChange={setCourse} className="md:w-64"
          options={[{ value: "all", label: "Semua kelas" }, ...owned.classes.filter((c) => !c.archived).map((c) => ({ value: c.courseId, label: c.title, hint: c.code }))]} />
      </div>
      <div className="mb-4 flex justify-end"><Button variant="tertiary" onClick={owned.refresh}>Perbarui daftar</Button></div>

      {rows.length === 0 ? (
        <EmptyState icon={<ClipboardCheck />} title={EMPTY[tab]}
          action={courseId !== "all" ? <Button variant="secondary" onClick={() => setCourse("all")}>Tampilkan semua kelas</Button> : undefined}>
          {courseId !== "all" ? "Filter kelas sedang aktif. Coba tampilkan semua kelas." : tab === "done" ? "Tugas yang Anda tandai selesai akan muncul di sini." : "Tugas baru dari dosen akan muncul di sini."}
        </EmptyState>
      ) : (
        <div className="rounded-lg border border-line bg-surface px-4">
          {groups.map(({ g, items }) => {
            const key = `${tab}-${g}`;
            const open = expanded.has(key);
            const shown = open ? items : items.slice(0, LIMIT);
            return (
              <Accordion key={key} defaultOpen={items.length > 0} title={groupLabels[g]}
                meta={<span className="rounded-full bg-subtle px-2 text-caption font-semibold tabular" aria-label={`${items.length} tugas`}>{items.length}</span>}>
                {items.length === 0 ? (
                  <p className="text-label text-muted">Tidak ada tugas.</p>
                ) : (
                  <>
                    <ul className="flex flex-col gap-2">{shown.map((t) => {
                      const course = owned.classes.find((item) => item.courseId === t.courseId);
                      return <li key={t.id}><TaskRow task={t} now={now} courseLabel={course ? { code: course.code, title: course.title } : null} /></li>;
                    })}</ul>
                    {items.length > LIMIT && (
                      <Button variant="tertiary" size="sm" className="mt-2" aria-expanded={open}
                        onClick={() => setExpanded((s) => { const n = new Set(s); if (open) n.delete(key); else n.add(key); return n; })}>
                        {open ? "Tampilkan lebih sedikit" : `Lihat semua (${items.length})`}
                      </Button>
                    )}
                  </>
                )}
              </Accordion>
            );
          })}
        </div>
      )}
    </div>
  );
}
