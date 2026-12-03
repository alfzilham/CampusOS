// Shared "semester → Tampilkan data → search → table → pagination" page body for S02, A03, A04 and L02 (WORKFLOW §3).
import { useRef, useState, type ReactNode } from "react";
import { FileSearch, FolderOpen, X } from "lucide-react";
import { Combobox, SearchInput } from "../ui/forms";
import { Button } from "../ui/Button";
import { EmptyState, ErrorState, Pagination, ResponsiveTable, SkeletonList, SyncNote, type Column } from "../ui/display";
import { useMockAction, useViewState } from "../../lib/demo";
import { terms } from "../../lib/fixtures";

const PAGE = 5;
const activeTerm = terms.find((t) => t.active)!.id;
const termLabel = (id: string) => terms.find((t) => t.id === id)?.label ?? id;

export function TermList<R extends { id: string; termId: string }>({ rows, columns, rowAction, caption, noun, searchLabel, search, emptyTitle, emptyText, before }: {
  rows: R[];
  columns: Column<R>[];
  rowAction?: (r: R) => ReactNode;
  caption: string;
  /** Counted thing, e.g. "mata kuliah". */
  noun: string;
  searchLabel: string;
  /** Text the search matches against. */
  search: (r: R) => string;
  emptyTitle: string;
  emptyText: string;
  /** Extra content between the filters and the results (e.g. a legend). */
  before?: ReactNode;
}) {
  const view = useViewState();
  const mock = useMockAction();
  const [draft, setDraft] = useState(activeTerm);
  const [applied, setApplied] = useState(activeTerm);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const req = useRef(0);

  // Data only changes on apply; a newer request always wins over a slower older one.
  const apply = (termId: string) => {
    const id = ++req.current;
    setLoading(true);
    setFailed(false);
    mock(termId, { ms: 700 })
      .then((t) => { if (id === req.current) { setApplied(t); setPage(1); } })
      .catch(() => { if (id === req.current) setFailed(true); })
      .finally(() => { if (id === req.current) setLoading(false); });
  };
  const reset = () => { setDraft(activeTerm); setQ(""); setPage(1); if (applied !== activeTerm) apply(activeTerm); };

  const termRows = view === "empty" ? [] : rows.filter((r) => r.termId === applied);
  const needle = q.trim().toLowerCase();
  const found = needle ? termRows.filter((r) => search(r).toLowerCase().includes(needle)) : termRows;
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const cur = Math.min(page, pages);
  const shown = found.slice((cur - 1) * PAGE, cur * PAGE);
  const filters = Number(applied !== activeTerm) + Number(!!needle);

  let body: ReactNode;
  if (view === "loading" || loading) body = <SkeletonList rows={PAGE} label="Memuat data" />;
  else if (view === "error" || failed) body = <ErrorState onRetry={() => apply(applied)} />;
  else if (termRows.length === 0)
    body = (
      <EmptyState icon={<FolderOpen />} title={emptyTitle} action={applied !== activeTerm ? <Button variant="secondary" onClick={reset}>Kembali ke semester aktif</Button> : undefined}>
        {emptyText}
      </EmptyState>
    );
  else if (found.length === 0)
    body = (
      <EmptyState icon={<FileSearch />} title="Tidak ada hasil" action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>}>
        Tidak ada {noun} yang cocok dengan “{q.trim()}” di {termLabel(applied)}.
      </EmptyState>
    );
  else
    body = (
      <>
        <ResponsiveTable caption={`${caption}, ${termLabel(applied)}`} columns={columns} rows={shown} rowAction={rowAction} />
        <Pagination page={cur} pages={pages} onPage={setPage} />
      </>
    );

  return (
    <div className="max-w-[900px]">
      <form
        className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 md:flex-row md:items-end"
        onSubmit={(e) => { e.preventDefault(); apply(draft); }}
        aria-label="Filter semester"
      >
        <Combobox label="Semester" value={draft} onChange={setDraft} searchable className="md:w-72" options={terms.map((t) => ({ value: t.id, label: t.label, hint: t.active ? "Semester aktif" : undefined }))} />
        <Button type="submit" loading={loading} className="md:mb-0.5">Tampilkan data</Button>
        {draft !== applied && !loading && <p className="text-caption text-muted md:mb-3" role="status">Pilihan belum diterapkan.</p>}
      </form>

      <div className="mt-4 flex flex-col gap-3">
        <SearchInput label={searchLabel} value={q} onChange={(v) => { setQ(v); setPage(1); }} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-green-soft px-3 text-caption font-semibold text-primary">
            Semester: {termLabel(applied)}
            {applied !== activeTerm && (
              <button type="button" onClick={reset} aria-label="Hapus filter semester" className="-mr-2 inline-flex size-9 items-center justify-center rounded-full hover:bg-white/60"><X aria-hidden className="size-3.5" /></button>
            )}
          </span>
          {needle && (
            <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-subtle px-3 text-caption font-semibold">
              Cari: {q.trim()}
              <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian" className="-mr-2 inline-flex size-9 items-center justify-center rounded-full hover:bg-white/60"><X aria-hidden className="size-3.5" /></button>
            </span>
          )}
          {filters > 0 && <Button variant="tertiary" size="sm" onClick={reset}>Atur ulang</Button>}
          {!loading && view !== "loading" && view !== "error" && !failed && (
            <span className="ml-auto text-label text-muted tabular" aria-live="polite">{found.length} {noun}</span>
          )}
        </div>
        {view === "stale" && <SyncNote stale onRefresh={() => apply(applied)} refreshing={loading} />}
      </div>

      {before && <div className="mt-4">{before}</div>}
      <div className="mt-4">{body}</div>
    </div>
  );
}
