import { useState } from "react";
import { useSearchParams } from "@/lib/router";
import { ClipboardCheck } from "lucide-react";
import { Accordion, EmptyState, ErrorState, PageHeader, SkeletonList, SyncNote } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Combobox, Segmented } from "../../components/ui/forms";
import { useResetView } from "../../components/classes/classUi";
import { useTasks } from "../../components/tasks/taskStore";
import { TaskRow, groupLabels, taskGroup, taskTab, type GroupKey, type TaskTab } from "../../components/tasks/taskUi";
import { courses } from "../../lib/fixtures";
import { useDemo, useMockAction, usePref, useViewState } from "../../lib/demo";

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
  const view = useViewState();
  const resetView = useResetView();
  const { toast, markSynced } = useDemo();
  const mock = useMockAction();
  const all = useTasks();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = usePref<TaskTab>("cos.tasks.tab", "assigned");
  const [prefCourse, setPrefCourse] = usePref("cos.tasks.kelas", "all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);
  const header = <PageHeader title="Tugas" description="Tugas dari semua kelas, dikelompokkan menurut tenggat." />;

  if (view === "loading") return <>{header}<SkeletonList rows={5} label="Memuat tugas" /></>;
  if (view === "error") return <>{header}<ErrorState title="Daftar tugas belum dapat dimuat" onRetry={resetView} /></>;

  // ?kelas= (from a class card menu) wins once; choosing in the filter stores the preference.
  const courseId = params.get("kelas") ?? prefCourse;
  const setCourse = (v: string) => { setPrefCourse(v); if (params.has("kelas")) { params.delete("kelas"); setParams(params, { replace: true }); } };
  const scoped = (view === "empty" ? [] : all).filter((t) => courseId === "all" || t.courseId === courseId);
  const count = (k: TaskTab) => scoped.filter((t) => taskTab(t) === k).length;
  const rows = scoped.filter((t) => taskTab(t) === tab);
  const groups = ORDER.map((g) => {
    const items = rows.filter((t) => taskGroup(t) === g)
      .sort((a, b) => (tab === "done" ? -1 : 1) * ((a.dueAt?.getTime() ?? 0) - (b.dueAt?.getTime() ?? 0)));
    return { g, items };
  }).filter(({ g, items }) => items.length || (tab === "assigned" && ALWAYS.includes(g)));

  const refresh = async () => {
    setRefreshing(true);
    try { await mock(null); markSynced(); resetView(); toast("Daftar tugas diperbarui (demo)", "success"); }
    catch { toast("Daftar tugas belum dapat diperbarui. Coba lagi.", "error"); }
    finally { setRefreshing(false); }
  };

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
          options={[{ value: "all", label: "Semua kelas" }, ...courses.filter((c) => !c.archived).map((c) => ({ value: c.id, label: c.title, hint: c.code }))]} />
      </div>
      <div className="mb-4"><SyncNote stale={view === "stale"} onRefresh={refresh} refreshing={refreshing} /></div>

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
                    <ul className="flex flex-col gap-2">{shown.map((t) => <li key={t.id}><TaskRow task={t} /></li>)}</ul>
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
