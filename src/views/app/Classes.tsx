import { useState } from "react";
import { Link } from "@/lib/router";
import { Archive, BookOpen, ChevronRight, Plus, RefreshCw } from "lucide-react";
import { Alert, DemoTag, EmptyState, ErrorState, PageHeader, Skeleton, SyncNote } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Combobox, Field, Segmented, TextInput } from "../../components/ui/forms";
import { Dialog } from "../../components/ui/overlay";
import { ApiCourseCard, CourseCard, useResetView } from "../../components/classes/classUi";
import { useOwnedClasses } from "../../components/classes/useOwnedClasses";
import { courses, terms, type Course, type CourseKind } from "../../lib/fixtures";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import type { ApiClassRecord } from "../../lib/classes-data";

const grid = "grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] lg:gap-4";
const activeTerm = terms.find((t) => t.active)!.id;

export default function Classes() {
  const view = useViewState();
  const { online, toast, markSynced, demoMode } = useDemo();
  const mock = useMockAction();
  const resetView = useResetView();
  const owned = useOwnedClasses(false);
  const [kind, setKind] = useState<CourseKind>("akademik");
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const activeTermId = demoMode ? activeTerm : owned.activeTermId;
  const term = selectedTerm ?? (demoMode ? activeTerm : activeTermId || "all");

  const header = <PageHeader title="Kelas" description="Kelas yang Anda ikuti pada periode terpilih." actions={demoMode ? <Button icon={<Plus aria-hidden className="size-5" />} onClick={() => setJoinOpen(true)}>Gabung kelas</Button> : undefined} />;
  const join = <JoinDialog open={joinOpen} onClose={() => setJoinOpen(false)} />;
  const loading = demoMode ? view === "loading" : owned.status === "loading";
  const failed = demoMode ? view === "error" : owned.status === "error";

  if (loading)
    return (
      <>{header}
        <div aria-busy="true" className={grid}>
          <span className="sr-only">Memuat kelas…</span>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-52 rounded-lg" />)}
        </div>{demoMode && join}
      </>
    );
  if (failed) return <>{header}<ErrorState title="Daftar kelas belum dapat dimuat" onRetry={demoMode ? resetView : owned.refresh} />{demoMode && join}</>;

  const demoClasses = view === "empty" ? [] : courses.filter((c) => !c.archived && c.termId === term);
  const ownedClasses = owned.classes.filter((c) => term === "all" || c.termId === term);
  const rows = demoMode ? demoClasses.filter((c) => c.kind === kind) : ownedClasses;
  const count = (k: CourseKind) => demoClasses.filter((c) => c.kind === k).length;

  const refresh = async () => {
    if (!demoMode) { owned.refresh(); return; }
    setRefreshing(true);
    try {
      await mock(null);
      markSynced();
      resetView();
      toast("Kehadiran diperbarui (demo)", "success");
    } catch {
      toast("Kehadiran belum dapat diperbarui. Coba lagi.", "error");
    } finally { setRefreshing(false); }
  };

  return (
    <>
      {header}
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        {demoMode
          ? <Segmented label="Jenis kelas" value={kind} onChange={setKind} options={[
              { value: "akademik", label: "Akademik", count: count("akademik") },
              { value: "umum", label: "Umum", count: count("umum") },
            ]} />
          : <Alert tone="info" title="Semua jenis kelas ditampilkan">API belum menyediakan kategori akademik atau umum.</Alert>}
        {(demoMode ? terms.length > 0 : owned.terms.length > 0) && <Combobox label="Periode" searchable value={term} onChange={setSelectedTerm} className="md:w-64"
          options={demoMode
            ? terms.map((t) => ({ value: t.id, label: t.label, hint: t.active ? "Periode berjalan" : undefined }))
            : [
                ...(owned.activeTermId === "all" ? [{ value: "all", label: "Semua periode" }] : []),
                ...owned.terms.map((t) => ({ value: t.id, label: t.label, hint: t.active ? "Periode berjalan" : undefined })),
              ]} />}
      </div>
      <div className="mb-5 flex flex-col gap-2 rounded-lg border border-line bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        {demoMode ? <SyncNote stale={view === "stale"} /> : <span className="text-caption text-muted">Data kelas dari akun Anda.</span>}
        <Button variant="secondary" size="sm" loading={demoMode ? refreshing : owned.status === "loading"} disabled={demoMode && !online} disabledReason={demoMode ? "Perlu koneksi internet" : undefined}
          icon={<RefreshCw aria-hidden className="size-4" />} onClick={refresh}>
          Perbarui kelas
        </Button>
      </div>

      {rows.length ? (
        <>
          {demoMode && <p className="mb-3 flex items-center gap-2 text-caption text-muted"><DemoTag /> Kehadiran dan jadwal pada kartu adalah data contoh.</p>}
          <ul className={grid}>{demoMode
            ? (rows as Course[]).map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><CourseCard course={c} /></li>)
            : (rows as ApiClassRecord[]).map((c) => <li key={c.id} className="flex min-w-0 [&>article]:flex-1"><ApiCourseCard course={c} /></li>)}</ul>
        </>
      ) : demoMode && term !== activeTerm ? (
        <EmptyState icon={<BookOpen />} title="Tidak ada kelas pada periode ini"
          action={<Button variant="secondary" onClick={() => setSelectedTerm(activeTerm)}>Tampilkan periode berjalan</Button>}>
          Data contoh hanya memuat kelas periode berjalan. Kelas lama yang sudah selesai ada di Kelas diarsipkan.
        </EmptyState>
      ) : (
        <EmptyState icon={<BookOpen />} title={demoMode ? `Belum ada kelas ${kind === "umum" ? "umum" : "akademik"}` : "Belum ada kelas pada periode ini"}
          action={demoMode ? <Button variant="secondary" icon={<Plus aria-hidden className="size-4" />} onClick={() => setJoinOpen(true)}>Gabung kelas</Button> : undefined}>
          {demoMode ? "Kelas yang Anda ikuti pada periode ini akan muncul di sini." : "Kelas milik akun Anda akan muncul di sini setelah tersedia dari API."}
        </EmptyState>
      )}

      <Link to="/app/kelas/arsip" className="mt-6 flex min-h-14 items-center gap-3 rounded-lg border border-line bg-surface px-4 text-label font-semibold hover:bg-subtle">
        <Archive aria-hidden className="size-5 text-muted" />
        <span className="flex-1">Kelas diarsipkan</span>
        <ChevronRight aria-hidden className="size-5 text-muted" />
      </Link>
      {demoMode && join}
    </>
  );
}

function JoinDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { online } = useDemo();
  const mock = useMockAction();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"ok" | "fail">();

  const close = () => { onClose(); setCode(""); setError(undefined); setResult(undefined); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return setError("Masukkan kode kelas.");
    setError(undefined); setBusy(true);
    try { await mock(null); setResult("ok"); } catch { setResult("fail"); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onClose={close} busy={busy} title="Gabung kelas" size="sm"
      description="Minta kode kelas kepada dosen. Di prototipe ini, bergabung hanya simulasi."
      footer={result === "ok"
        ? <Button onClick={close}>Tutup</Button>
        : <>
            <Button variant="tertiary" onClick={close} disabled={busy}>Batal</Button>
            <Button type="submit" form="join-form" loading={busy} disabled={!online} disabledReason="Perlu koneksi internet">Gabung</Button>
          </>}>
      {result === "ok" ? (
        <Alert tone="info" title="Kode diterima (demo)">
          Bergabung ke kelas belum tersedia di prototipe, jadi tidak ada kelas yang ditambahkan. Izin bergabung di sistem kampus belum diputuskan.
        </Alert>
      ) : (
        <form id="join-form" onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Field label="Kode kelas" hint="Contoh: ab12cd3" error={error}>
            {(f) => <TextInput id={f.id} aria-describedby={f.describedBy} invalid={f.invalid} value={code} autoComplete="off" autoCapitalize="none"
              onChange={(e) => setCode(e.target.value)} />}
          </Field>
          {result === "fail" && <Alert tone="error" title="Kode belum dapat diperiksa" urgent>Periksa koneksi lalu coba lagi.</Alert>}
        </form>
      )}
    </Dialog>
  );
}
