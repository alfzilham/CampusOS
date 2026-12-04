// Global search (WIREFRAME §1): fixture results for classes, tasks, schedule, guides and pages only.
import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { BookOpen, CalendarDays, ClipboardList, FileText, LayoutGrid, SearchX } from "lucide-react";
import { Dialog } from "./ui/overlay";
import { SearchInput } from "./ui/forms";
import { courses, events, tasks } from "../lib/fixtures";
import { fetchOwnedGlobalSearchData, searchDemoGlobalSearchData, searchOwnedGlobalSearchData, type OwnedGlobalSearchData } from "../lib/global-search-data";
import { docs, docText } from "../lib/docs";
import { groups } from "../lib/nav";
import { useDemo } from "../lib/demo";

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState("");
  const { user, demoMode, authReady } = useDemo();
  const userId = user?.id;
  const [remote, setRemote] = useState<{ ownerId: string; status: "loading" | "ready" | "error"; data: OwnedGlobalSearchData }>({
    ownerId: "",
    status: "error",
    data: { classes: [], tasks: [], events: [] },
  });

  useEffect(() => {
    if (!open || demoMode || !authReady || !userId) return;
    const controller = new AbortController();
    void fetchOwnedGlobalSearchData(controller.signal).then((data) => {
      if (!controller.signal.aborted) setRemote({ ownerId: userId, status: "ready", data });
    }).catch(() => {
      if (!controller.signal.aborted) setRemote({ ownerId: userId, status: "error", data: { classes: [], tasks: [], events: [] } });
    });
    return () => controller.abort();
  }, [open, demoMode, authReady, userId]);

  const currentRemote = !demoMode && authReady && userId && remote.ownerId === userId ? remote : undefined;
  const searchStatus = demoMode ? "ready" : !authReady ? "loading" : !userId ? "error" : currentRemote?.status ?? "loading";
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const has = (...values: (string | undefined)[]) => values.some((value) => value?.toLowerCase().includes(s));
    const recordGroups = demoMode
      ? (() => {
          const demo = searchDemoGlobalSearchData({ classes: courses, tasks, events }, s);
          return [
            { label: "Kelas", icon: BookOpen, items: demo.classes },
            { label: "Tugas", icon: ClipboardList, items: demo.tasks },
            { label: "Jadwal", icon: CalendarDays, items: demo.events },
          ];
        })()
      : currentRemote?.status === "ready"
        ? (() => {
            const owned = searchOwnedGlobalSearchData(currentRemote.data, s);
            return [
              { label: "Kelas", icon: BookOpen, items: owned.classes },
              { label: "Tugas", icon: ClipboardList, items: owned.tasks },
              { label: "Jadwal", icon: CalendarDays, items: owned.events },
            ];
          })()
        : [];
    const staticGroups = [
      { label: "Panduan", icon: FileText, items: docs.filter((d) => docText(d).includes(s)).map((d) => ({ to: `/docs/${d.slug}`, title: d.title, meta: d.category })) },
      { label: "Halaman", icon: LayoutGrid, items: groups.filter((g) => !g.assistantOnly || user?.role === "student-assistant").flatMap((g) => g.items).filter((i) => has(i.label, i.description)).map((i) => ({ to: i.to, title: i.label, meta: i.description ?? "" })) },
    ];
    return [...recordGroups, ...staticGroups].filter((g) => g.items.length);
  }, [q, user, demoMode, currentRemote]);
  const total = results.reduce((n, g) => n + g.items.length, 0);

  return (
    <Dialog open={open} onClose={() => { onClose(); setQ(""); }} title="Cari di CampusOS" variant="sheet" size="lg">
      <SearchInput label="Cari kelas, tugas, jadwal atau panduan" value={q} onChange={setQ} debounce={200} />
      <p className="sr-only" aria-live="polite">{q ? `${total} hasil` : ""}</p>
      <div className="mt-4 min-h-40">
        {!q && <p className="text-label text-muted">Ketik nama kelas, kode mata kuliah, judul tugas atau topik panduan. {demoMode ? "Pencarian mencakup data contoh demo." : "Hasil kelas, tugas dan jadwal diambil dari akun Anda."}</p>}
        {!demoMode && q && searchStatus === "loading" && <p role="status" className="text-label text-muted">Memuat kelas, tugas dan jadwal akun Anda…</p>}
        {!demoMode && q && searchStatus === "error" && <p role="alert" className="text-label text-danger">Data pencarian akun tidak dapat dimuat. Panduan dan halaman tetap dapat dicari.</p>}
        {q && total === 0 && (demoMode || searchStatus === "ready") && (
          <div className="flex flex-col items-center py-8 text-center">
            <SearchX aria-hidden className="mb-2 size-8 text-muted" />
            <p className="font-semibold">Tidak ada hasil untuk “{q}”</p>
            <p className="text-label text-muted">Coba kata lain, misalnya “logika” atau “laporan”.</p>
          </div>
        )}
        {results.map((g) => (
          <section key={g.label} className="mb-4" aria-labelledby={`gs-${g.label}`}>
            <h3 id={`gs-${g.label}`} className="mb-1 text-caption font-bold text-muted">{g.label}</h3>
            <ul>
              {g.items.slice(0, 6).map((it) => (
                <li key={it.to + it.title}>
                  <Link to={it.to} onClick={onClose} className="flex min-h-12 items-center gap-3 rounded-md px-2 hover:bg-subtle">
                    <g.icon aria-hidden className="size-5 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label font-semibold">{it.title}</span>
                      {it.meta && <span className="block truncate text-caption text-muted">{it.meta}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
