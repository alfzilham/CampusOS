import { useEffect, useState } from "react";
import { apiGet, apiGetAllPages } from "@/lib/api";
import { FileSearch, FolderOpen } from "lucide-react";
import { PageHeader, EmptyState, ErrorState, Pagination, ResponsiveTable, SkeletonList, SyncNote, type Column } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Combobox, SearchInput } from "../../components/ui/forms";
import { ScheduleViewLinks } from "../../components/schedule/schedule";
import { TermList } from "../../components/academic/TermList";
import { useDemo } from "../../lib/demo";
import { longDate, time, weekday } from "../../lib/format";
import { courses, events, terms, type Term } from "../../lib/fixtures";

const demoRows = courses.map((course) => {
  const slots = [...new Set(events
    .filter((event) => event.courseId === course.id && event.kind !== "tugas")
    .map((event) => `${longDate(event.startsAt).split(",")[0]} ${time(event.startsAt)}${event.endsAt ? `–${time(event.endsAt)}` : ""}`))];
  return { id: course.id, termId: course.termId, code: course.code, title: course.title, section: course.section, sks: course.sks, slots };
});
type CourseRow = (typeof demoRows)[number];

interface CourseResponse {
  id: string;
  termId: string;
  code: string;
  title: string;
  section: string;
  sks: number;
  events: { startsAt: string; endsAt: string | null }[];
}

function courseRows(rows: CourseResponse[]): CourseRow[] {
  return rows.map((course) => ({
    id: course.id,
    termId: course.termId,
    code: course.code,
    title: course.title,
    section: course.section,
    sks: course.sks,
    slots: [...new Set(course.events.map((event) => {
      const startsAt = new Date(event.startsAt);
      return `${weekday(startsAt)} ${time(startsAt)}${event.endsAt ? `–${time(new Date(event.endsAt))}` : ""}`;
    }))],
  }));
}

const columns: Column<CourseRow>[] = [
  { key: "code", header: "Kode", cell: (row) => <span className="tabular">{row.code}</span> },
  { key: "title", header: "Mata kuliah", primary: true, cell: (row) => row.title },
  { key: "section", header: "Kelas", cell: (row) => row.section },
  { key: "sks", header: "SKS", cell: (row) => <span className="tabular">{row.sks}</span> },
  { key: "slot", header: "Hari & jam", cell: (row) => row.slots.length ? <span className="tabular">{row.slots.join(", ")}</span> : <span className="text-muted">Belum ada data</span> },
];

function DemoScheduleSemester() {
  return (
    <>
      <PageHeader title="Jadwal semester" description="Daftar mata kuliah per semester dari data contoh SIM Kuliah." />
      <ScheduleViewLinks current="semester" />
      <TermList<CourseRow>
        rows={demoRows}
        caption="Jadwal kuliah semester"
        noun="mata kuliah"
        searchLabel="Cari kode atau mata kuliah"
        search={(row) => `${row.code} ${row.title}`}
        emptyTitle="Belum ada jadwal di semester ini"
        emptyText="Data contoh tidak memuat mata kuliah untuk semester yang dipilih."
        columns={columns}
      />
    </>
  );
}

function ApiScheduleSemester() {
  const [apiTerms, setApiTerms] = useState<Term[]>([]);
  const [termsLoaded, setTermsLoaded] = useState(false);
  const [termsFailed, setTermsFailed] = useState(false);
  const [draft, setDraft] = useState(terms.find((term) => term.active)?.id ?? "");
  const [applied, setApplied] = useState("");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [rows, setRows] = useState<CourseRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [loadedQueryKey, setLoadedQueryKey] = useState("");
  const [failedQueryKey, setFailedQueryKey] = useState("");
  const [refreshToken, setRefreshToken] = useState(0);
  const queryKey = `${applied}|${page}|${debouncedQuery}|${refreshToken}`;
  const loading = !termsLoaded || (!!applied && loadedQueryKey !== queryKey && failedQueryKey !== queryKey);
  const failed = termsFailed || failedQueryKey === queryKey;
  const refreshing = loading && termsLoaded;
  const activeTerm = apiTerms.find((term) => term.active)?.id ?? apiTerms[0]?.id ?? "";
  const activeLabel = apiTerms.find((term) => term.id === applied)?.label ?? applied;
  const filtered = Number(applied !== activeTerm) + Number(!!debouncedQuery);

  useEffect(() => {
    const controller = new AbortController();
    apiGetAllPages<Term>("/api/v1/schedule/terms", new URLSearchParams(), controller.signal)
      .then((result) => {
        setApiTerms(result);
        const active = result.find((term) => term.active)?.id ?? result[0]?.id ?? "";
        setDraft(active);
        setApplied(active);
        setTermsFailed(false);
      })
      .catch(() => { if (!controller.signal.aborted) setTermsFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setTermsLoaded(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!termsLoaded || !applied) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ termId: applied, page: String(page), limit: "5", q: debouncedQuery });
    apiGet<CourseResponse[]>(`/api/v1/schedule/courses?${params}`, controller.signal)
      .then((result) => {
        setRows(courseRows(result.data));
        setTotal(result.meta.pagination?.total ?? 0);
        setTotalPages(result.meta.pagination?.totalPages ?? 0);
        setLoadedQueryKey(queryKey);
        setFailedQueryKey("");
      })
      .catch(() => { if (!controller.signal.aborted) setFailedQueryKey(queryKey); });
    return () => controller.abort();
  }, [termsLoaded, applied, page, debouncedQuery, refreshToken, queryKey]);

  const reset = () => {
    setDraft(activeTerm);
    setQuery("");
    setPage(1);
    if (applied !== activeTerm) setApplied(activeTerm);
    else setRefreshToken((value) => value + 1);
  };
  const apply = () => { setApplied(draft); setPage(1); };
  const termOptions = (termsLoaded ? apiTerms : terms).map((term) => ({ value: term.id, label: term.label, hint: term.active ? "Semester aktif" : undefined }));

  let body;
  if (!termsLoaded || loading) body = <SkeletonList rows={5} label="Memuat jadwal semester" />;
  else if (termsFailed || failed) body = <ErrorState title="Jadwal semester belum dapat dimuat" onRetry={() => setRefreshToken((value) => value + 1)} />;
  else if (!apiTerms.length || total === 0) {
    body = (
      <EmptyState icon={<FolderOpen />} title="Belum ada jadwal di semester ini" action={applied !== activeTerm ? <Button variant="secondary" onClick={reset}>Kembali ke semester aktif</Button> : undefined}>
        Akun ini belum memiliki data mata kuliah untuk semester yang dipilih.
      </EmptyState>
    );
  } else if (rows.length === 0 && debouncedQuery) {
    body = <EmptyState icon={<FileSearch />} title="Tidak ada hasil" action={<Button variant="secondary" onClick={() => setQuery("")}>Hapus pencarian</Button>}>Tidak ada mata kuliah yang cocok dengan “{debouncedQuery}” di {activeLabel}.</EmptyState>;
  } else {
    body = <><ResponsiveTable caption={`Jadwal kuliah semester, ${activeLabel}`} columns={columns} rows={rows} /><Pagination page={page} pages={Math.max(1, totalPages)} onPage={setPage} /></>;
  }

  return (
    <>
      <PageHeader title="Jadwal semester" description="Daftar mata kuliah dan waktu pertemuan pada semester terpilih." />
      <ScheduleViewLinks current="semester" />
      <div className="max-w-[900px]">
        <form className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 md:flex-row md:items-end" onSubmit={(event) => { event.preventDefault(); apply(); }} aria-label="Filter semester">
          <Combobox label="Semester" value={draft} onChange={setDraft} searchable className="md:w-72" options={termOptions} />
          <Button type="submit" loading={loading} className="md:mb-0.5" disabled={!termsLoaded || termsFailed || !apiTerms.length}>Tampilkan data</Button>
          {draft !== applied && !loading && <p className="text-caption text-muted md:mb-3" role="status">Pilihan belum diterapkan.</p>}
        </form>

        <div className="mt-4 flex flex-col gap-3">
          <SearchInput label="Cari kode atau mata kuliah" value={query} onChange={(value) => { setQuery(value); setPage(1); }} />
          <div className="flex flex-wrap items-center gap-2">
            {applied && <span className="inline-flex min-h-9 items-center rounded-full bg-green-soft px-3 text-caption font-semibold text-primary">Semester: {activeLabel}</span>}
            {debouncedQuery && <span className="inline-flex min-h-9 items-center rounded-full bg-subtle px-3 text-caption font-semibold">Cari: {debouncedQuery}</span>}
            {filtered > 0 && <Button variant="tertiary" size="sm" onClick={reset}>Atur ulang</Button>}
            {!loading && !failed && <span className="ml-auto text-label text-muted tabular" aria-live="polite">{total} mata kuliah</span>}
          </div>
          <SyncNote onRefresh={() => setRefreshToken((value) => value + 1)} refreshing={refreshing} />
        </div>
        <div className="mt-4">{body}</div>
      </div>
    </>
  );
}

export default function ScheduleSemester() {
  const { demoMode } = useDemo();
  return demoMode ? <DemoScheduleSemester /> : <ApiScheduleSemester />;
}
