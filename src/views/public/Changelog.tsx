// Public changelog reads the repository's Keep a Changelog source.
import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, ScrollText, SearchX } from "lucide-react";
import { useDocumentTitle } from "../../lib/hooks";
import { EmptyState } from "../../components/ui/display";
import { SearchInput, Segmented } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";
import { SourceNote } from "../../components/public/release";
import type { ChangelogEntry } from "../../lib/changelog";

type Cat = "semua" | string;

export default function Changelog({ entries }: { entries: ChangelogEntry[] }) {
  useDocumentTitle("Changelog");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Cat>("semua");
  const categories = Array.from(new Set(entries.flatMap((r) => r.categories.map((c) => c.name))));
  const query = q.trim().toLowerCase();
  const shown = useMemo(() => entries
    .map((r) => ({ ...r, categories: r.categories.filter((c) => cat === "semua" || c.name === cat) }))
    .filter((r) => r.categories.length > 0)
    .filter((r) => !query || [r.version, r.title, ...r.categories.flatMap((c) => [c.name, ...c.items])].join(" ").toLowerCase().includes(query)),
  [entries, cat, query]);

  const filters = (
    <div className="flex flex-col gap-3">
      <SearchInput label="Cari catatan rilis" placeholder="Cari versi atau perubahan" value={q} onChange={setQ} />
      <Segmented<Cat> label="Kategori perubahan" value={cat} onChange={setCat}
        options={[{ value: "semua", label: "Semua" }, ...categories.map((c) => ({ value: c, label: c }))]} />
    </div>
  );

  let body;
  if (entries.length === 0) {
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
              {r.date && <p className="text-label text-muted"><time dateTime={r.date}>{r.date}</time></p>}
            </div>
            <div className="min-w-0">
              <p className="text-body font-semibold">{r.title}</p>
              {r.categories.map((c) => (
                <section key={c.name} className="mt-3">
                  <h3 className="text-label font-bold text-muted">{c.name}</h3>
                  <ul className="mt-1 list-disc pl-5 text-label">{c.items.map((it) => <li key={it} className="mt-1">{it}</li>)}</ul>
                </section>
              ))}
              <Link to={`/changelog/${r.slug}`} className="mt-4 inline-flex min-h-11 items-center gap-1 text-label font-semibold text-primary hover:underline">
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
          <div className="mb-4 rounded-md border border-dashed border-control px-3 py-2 text-caption text-muted" role="note">
            Riwayat lengkap tersedia mulai v1.0.0. Tag v1.1.0–v1.9.0 belum memiliki catatan rilis terperinci.
          </div>
          <p className="sr-only" aria-live="polite">{query || cat !== "semua" ? `${shown.length} rilis cocok` : ""}</p>
          {body}
        </div>
      </div>
    </div>
  );
}
