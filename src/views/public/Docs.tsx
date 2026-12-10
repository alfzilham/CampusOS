// P02 /docs: intro, full-width search over title + body, quick start, articles by category, troubleshooting.
import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { ArrowRight, ExternalLink, FileText, History, LifeBuoy, LogIn, SearchX } from "lucide-react";
import { docCategories, docs, docText } from "../../lib/docs";
import { useDocumentTitle } from "../../lib/hooks";
import { Card, EmptyState } from "../../components/ui/display";
import { SearchInput } from "../../components/ui/forms";
import { Button, ButtonLink } from "../../components/ui/Button";
import { DocStatus, DocsNavButton, DocsSidebar, categoryId } from "../../components/docs/DocsNav";

function ArticleLink({ slug }: { slug: string }) {
  const d = docs.find((x) => x.slug === slug)!;
  return (
    <li>
      <Link to={`/docs/${d.slug}`} className="group flex min-h-11 flex-col gap-1 rounded-md border border-line bg-surface p-4 hover:border-control">
        <span className="flex items-start justify-between gap-3">
          <span className="text-body font-semibold group-hover:underline">{d.title}</span>
          <ArrowRight aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
        </span>
        <span className="text-label text-muted">{d.summary}</span>
        <span className="mt-1"><DocStatus status={d.status} /></span>
      </Link>
    </li>
  );
}

export default function Docs() {
  useDocumentTitle("Dokumentasi");
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const results = useMemo(() => (query ? docs.filter((d) => docText(d).includes(query)) : []), [query]);

  return (
    <div className="mx-auto flex max-w-[1200px] gap-8 px-4 py-8 md:px-6 md:py-10">
      <DocsSidebar from="md" />
      <div className="min-w-0 flex-1">
        <div className="mb-4"><DocsNavButton from="md" /></div>
        <header className="mb-6">
          <p className="text-label font-semibold text-primary">Dokumentasi</p>
          <h1 className="mt-1 text-h1 font-bold md:text-[34px] md:leading-[42px]">Panduan memakai CampusOS</h1>
          <p className="mt-2 max-w-[62ch] text-body text-muted">
            Cara memakai setiap fitur di prototipe, termasuk bagian yang masih simulasi. Bisa dibaca tanpa masuk.
          </p>
        </header>

        <SearchInput label="Cari panduan" placeholder="Cari panduan, misalnya absensi atau offline" value={q} onChange={setQ} />
        <p className="sr-only" aria-live="polite">{query ? `${results.length} panduan ditemukan` : ""}</p>

        {query ? (
          <section aria-labelledby="hasil" className="mt-6">
            <h2 id="hasil" className="mb-3 text-h3 font-bold">
              Hasil untuk &quot;{q.trim()}&quot; <span className="text-label font-semibold text-muted tabular">{results.length}</span>
            </h2>
            {results.length ? (
              <ul className="flex flex-col gap-2">{results.map((d) => <ArticleLink key={d.slug} slug={d.slug} />)}</ul>
            ) : (
              <EmptyState icon={<SearchX />} title="Panduan tidak ditemukan"
                action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>}>
                Coba kata yang lebih umum, misalnya &quot;jadwal&quot;, &quot;tugas&quot; atau &quot;pasang&quot;. Atau buka <Link className="font-semibold text-primary underline" to="/docs/masalah-umum">Mengatasi masalah umum</Link>.
              </EmptyState>
            )}
          </section>
        ) : (
          <>
            <section aria-labelledby="informasi-hukum" className="mt-8">
              <h2 id="informasi-hukum" className="mb-3 text-h2 font-bold">Informasi hukum</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                <li><Link to="/privacy" className="flex min-h-11 items-center rounded-md border border-line bg-surface px-4 text-label font-semibold hover:border-control">Kebijakan privasi</Link></li>
                <li><Link to="/terms" className="flex min-h-11 items-center rounded-md border border-line bg-surface px-4 text-label font-semibold hover:border-control">Ketentuan layanan</Link></li>
              </ul>
            </section>
            <Card className="mt-6 overflow-hidden lg:hidden">
              <QuickStart />
            </Card>
            {docCategories.map((c) => (
              <section key={c} aria-labelledby={categoryId(c)} className="mt-8">
                <h2 id={categoryId(c)} tabIndex={-1} className="mb-3 text-h2 font-bold outline-none">{c}</h2>
                <ul className="grid gap-2 md:grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))]">
                  {docs.filter((d) => d.category === c).map((d) => <ArticleLink key={d.slug} slug={d.slug} />)}
                </ul>
              </section>
            ))}
            <section aria-labelledby="dokumen-teknis" className="mt-8">
              <h2 id="dokumen-teknis" className="mb-3 text-h2 font-bold">Dokumen proyek</h2>
              <Card className="p-4">
                <p className="mb-3 text-label text-muted">Dokumentasi teknis untuk kontributor dan klien API. Berkas dibuka di GitHub.</p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {[
                    { slug: "PRD", extension: "md", description: "Tujuan produk dan urutan modul" },
                    { slug: "SPEC", extension: "md", description: "Perilaku, izin, dan status migrasi" },
                    { slug: "ARCHITECTURE", extension: "md", description: "Lapisan aplikasi dan backend saat ini" },
                    { slug: "CONTEXT", extension: "md", description: "Orientasi ringkas repo" },
                    { slug: "OpenAPI", extension: "yaml", description: "Kontrak REST `/api/v1`" },
                  ].map(({ slug, extension, description }) => (
                    <li key={slug}>
                      <a href={`https://github.com/alfzilham/CampusOS/blob/main/docs/${slug === "OpenAPI" ? "openapi" : slug}.${extension}`} target="_blank" rel="noreferrer"
                        className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-line bg-surface p-3 text-label hover:border-control">
                        <span className="flex min-w-0 items-center gap-2"><FileText aria-hidden className="size-4 shrink-0 text-primary" /><span><strong>{slug === "OpenAPI" ? "openapi.yaml" : `${slug}.md`}</strong><span className="block text-caption text-muted">{description}</span></span></span>
                        <ExternalLink aria-hidden className="size-4 shrink-0 text-muted" />
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          </>
        )}
      </div>

      <aside className="hidden w-[240px] shrink-0 flex-col gap-4 self-start lg:sticky lg:top-20 lg:flex">
        <Card><QuickStart /></Card>
        <Card className="p-4">
          <h2 className="flex items-center gap-2 text-label font-bold"><LifeBuoy aria-hidden className="size-5 text-primary" />Ada kendala?</h2>
          <p className="mt-1 text-label text-muted">Data tidak muncul atau tombol tidak bisa ditekan.</p>
          <Link to="/docs/masalah-umum" className="mt-2 inline-flex min-h-11 items-center gap-1 text-label font-semibold text-primary hover:underline">Mengatasi masalah<ArrowRight aria-hidden className="size-4" /></Link>
        </Card>
        <Card className="p-4">
          <h2 className="flex items-center gap-2 text-label font-bold"><History aria-hidden className="size-5 text-primary" />Perubahan terbaru</h2>
          <Link to="/changelog" className="mt-1 inline-flex min-h-11 items-center gap-1 text-label font-semibold text-primary hover:underline">Lihat changelog<ArrowRight aria-hidden className="size-4" /></Link>
        </Card>
      </aside>
    </div>
  );
}

function QuickStart() {
  return (
    <div className="p-4">
      <h2 className="text-h3 font-bold">Mulai cepat</h2>
      <ol className="mt-3 flex flex-col gap-3 text-label">
        {["Daftar dengan email kampus ac.id.", "Ikuti kelas dari Jelajah atau dengan kode kelas.", "Lihat jadwal, tugas dan absensi di Beranda."].map((s, i) => (
          <li key={s} className="flex gap-3">
            <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-yellow-soft text-caption font-bold text-yellow-ink tabular">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-col gap-2">
        <ButtonLink to="/docs/mulai" variant="secondary" className="w-full">Baca panduan mulai</ButtonLink>
        <ButtonLink to="/login" variant="tertiary" className="w-full" icon={<LogIn aria-hidden className="size-4" />}>Masuk</ButtonLink>
      </div>
    </div>
  );
}
