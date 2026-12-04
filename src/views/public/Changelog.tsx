// P04 /changelog: release feed with search + category filter and loading/empty/error/stale demo states.
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "@/lib/router";
import { AlertTriangle, ArrowRight, Database, ScrollText, SearchX } from "lucide-react";
import { releases } from "../../lib/fixtures";
import { plainDate } from "../../lib/format";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, EmptyState, Skeleton } from "../../components/ui/display";
import { SearchInput, Segmented } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";
import { ReleaseBadges, SourceNote, releaseCategories } from "../../components/public/release";

type Cat = "semua" | (typeof releaseCategories)[number];
const emptyReleases: typeof releases = [];

export default function Changelog() {
  useDocumentTitle("Changelog");
  const view = useViewState();
  const { setViewState, toast } = useDemo();
  const mock = useMockAction();
  const [, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("semua");
  const [retrying, setRetrying] = useState(false);

  const source = view === "empty" ? emptyReleases : releases;
  const query = q.trim().toLowerCase();
  const shown = useMemo(() => source
    .map((r) => ({ ...r, categories: r.categories.filter((c) => cat === "semua" || c.name === cat) }))
    .filter((r) => r.categories.length > 0)
    .filter((r) => !query || [r.version, r.title, ...r.categories.flatMap((c) => [c.name, ...c.items])].join(" ").toLowerCase().includes(query)),
  [source, cat, query]);

  const retry = async () => {
    setRetrying(true);
    try {
      await mock(null);
      setViewState("normal");
      setParams((p) => { p.delete("state"); return p; }, { replace: true });
      toast("Catatan rilis contoh dimuat ulang (demo).", "success");
    } catch {
      toast("Masih belum dapat memperbarui. Periksa koneksi.", "error");
    } finally { setRetrying(false); }
  };

  const filters = (
    <div className="flex flex-col gap-3">
      <SearchInput label="Cari catatan rilis" placeholder="Cari versi atau perubahan" value={q} onChange={setQ} />
      <Segmented<Cat> label="Kategori perubahan" value={cat} onChange={setCat}
        options={[{ value: "semua", label: "Semua" }, ...releaseCategories.map((c) => ({ value: c, label: c }))]} />
    </div>
  );

  let body;
  if (view === "loading") {
    body = (
      <div aria-busy="true" className="flex flex-col gap-4">
        <span className="sr-only" aria-live="polite">Memuat catatan rilis…</span>
        {[0, 1].map((i) => (
          <div key={i} className="grid gap-4 rounded-lg border border-line bg-surface p-5 lg:grid-cols-[180px_minmax(0,1fr)]">
            <div className="space-y-2"><Skeleton className="h-6 w-20" /><Skeleton className="h-4 w-28" /></div>
            <div className="space-y-2"><Skeleton className="h-5 w-3/5" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>
          </div>
        ))}
      </div>
    );
  } else if (source.length === 0) {
    body = <EmptyState icon={<ScrollText />} title="Belum ada catatan rilis.">Catatan rilis akan tampil di sini setelah versi pertama diterbitkan.</EmptyState>;
  } else if (shown.length === 0) {
    body = (
      <EmptyState icon={<SearchX />} title="Tidak ada perubahan yang cocok"
        action={<Button variant="secondary" onClick={() => { setQ(""); setCat("semua"); }}>Hapus pencarian dan filter</Button>}>
        Coba kata kunci lain atau pilih kategori Semua.
      </EmptyState>
    );
  } else {
    body = (
      <ol className="flex flex-col gap-4" aria-label="Daftar rilis">
        {shown.map((r) => (
          <li key={r.version} className="grid gap-4 rounded-lg border border-line bg-surface p-5 lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 lg:flex-col lg:items-start">
              <h2 className="text-h2 font-bold tabular">v{r.version}</h2>
              <ReleaseBadges r={r} />
              <p className="text-label text-muted"><time dateTime={r.publishedAt.toISOString()}>{plainDate(r.publishedAt)}</time></p>
            </div>
            <div className="min-w-0">
              <p className="text-body font-semibold">{r.title}</p>
              {r.categories.map((c) => (
                <section key={c.name} className="mt-3">
                  <h3 className="text-label font-bold text-muted">{c.name}</h3>
                  <ul className="mt-1 list-disc pl-5 text-label">{c.items.map((it) => <li key={it} className="mt-1">{it}</li>)}</ul>
                </section>
              ))}
              <Link to={`/changelog/${r.version}`} className="mt-4 inline-flex min-h-11 items-center gap-1 text-label font-semibold text-primary hover:underline">
                Baca detail<span className="sr-only"> versi {r.version}</span><ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 md:px-6 md:py-10">
      <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <p className="text-label font-semibold text-primary">Changelog</p>
          <h1 className="mt-1 text-h1 font-bold md:text-[34px] md:leading-[42px]">Catatan rilis</h1>
          <p className="mt-2 text-body text-muted">Perubahan pada prototipe CampusOS per versi: yang ditambahkan, diubah, diperbaiki dan peningkatan aksesibilitas.</p>
          <div className="mt-3"><SourceNote /></div>
          <div className="mt-6 hidden lg:block">{filters}</div>
        </div>

        <div className="min-w-0 max-w-[900px]">
          <div className="mb-4 lg:hidden">{filters}</div>
          <div className="mb-4 flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-md border border-dashed border-control px-3 py-2 text-caption font-semibold text-muted" role="note">
              <Database aria-hidden className="size-4 shrink-0" />Data contoh · belum tersinkron dengan GitHub
            </div>
            {view === "stale" && (
              <Alert tone="warning" title="Catatan rilis mungkin belum lengkap">
                Daftar ini adalah salinan contoh terakhir yang tersimpan. Versi yang lebih baru bisa saja belum tampil.
              </Alert>
            )}
            {view === "error" && (
              <Alert tone="error" urgent title="Catatan rilis belum dapat diperbarui"
                action={<Button variant="secondary" size="sm" loading={retrying} onClick={retry}>Coba lagi</Button>}>
                Sumber catatan rilis tidak merespons. Di bawah ini data contoh terakhir yang tersimpan.
              </Alert>
            )}
          </div>
          {view === "error" && source.length > 0 && (
            <p className="mb-3 flex items-center gap-1.5 text-caption font-semibold text-muted"><AlertTriangle aria-hidden className="size-4" />Menampilkan data lama</p>
          )}
          <p className="sr-only" aria-live="polite">{view === "normal" && (query || cat !== "semua") ? `${shown.length} rilis cocok` : ""}</p>
          {body}
        </div>
      </div>
    </div>
  );
}
