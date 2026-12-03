// P05 /changelog/:version: heading, date, category anchors, notes rendered as plain text (no HTML injection), prev/next.
import { Link, useParams } from "@/lib/router";
import { ArrowLeft, ArrowRight, FileQuestion } from "lucide-react";
import { releases } from "../../lib/fixtures";
import { plainDate } from "../../lib/format";
import { useDocumentTitle } from "../../lib/hooks";
import { Breadcrumb, DemoTag, EmptyState } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { ReleaseBadges, SourceNote, anchorFor } from "../../components/public/release";

export default function ChangelogVersion() {
  const { version = "" } = useParams();
  const i = releases.findIndex((r) => r.version === version);
  const r = releases[i];
  useDocumentTitle(r ? `Versi ${r.version}` : "Versi tidak ditemukan");

  if (!r)
    return (
      <div className="mx-auto max-w-[760px] px-4 py-10 md:px-6">
        <Breadcrumb items={[{ label: "Changelog", to: "/changelog" }, { label: "Tidak ditemukan" }]} />
        <h1 className="sr-only">Versi tidak ditemukan</h1>
        <EmptyState icon={<FileQuestion />} title="Versi tidak ditemukan" action={<ButtonLink to="/changelog">Kembali ke changelog</ButtonLink>}>
          Tidak ada catatan rilis untuk versi &quot;{version}&quot;. Periksa nomor versinya atau lihat daftar semua rilis.
        </EmptyState>
      </div>
    );

  // releases are newest first: "newer" sits before, "older" after.
  const newer = releases[i - 1], older = releases[i + 1];

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 md:px-6 md:py-10">
      <Breadcrumb items={[{ label: "Changelog", to: "/changelog" }, { label: `Versi ${r.version}` }]} />
      <header className="border-b border-line pb-6">
        <div className="flex flex-wrap items-center gap-2"><ReleaseBadges r={r} /><DemoTag /></div>
        <h1 className="mt-2 text-h1 font-bold md:text-[34px] md:leading-[42px]">
          <span className="tabular">v{r.version}</span>: {r.title}
        </h1>
        <p className="mt-2 text-body text-muted">Diterbitkan <time dateTime={r.publishedAt.toISOString()}>{plainDate(r.publishedAt)}</time></p>
        <div className="mt-2"><SourceNote /></div>
        <nav aria-label="Kategori di versi ini" className="mt-4">
          <ul className="flex flex-wrap gap-2">
            {r.categories.map((c) => (
              <li key={c.name}>
                <a href={`#${anchorFor(c.name)}`} className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-3 text-label font-semibold hover:bg-subtle">
                  {c.name} <span className="ml-1.5 text-muted tabular">{c.items.length}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="prose-doc">
        {r.categories.map((c) => (
          <section key={c.name} aria-labelledby={anchorFor(c.name)}>
            <h2 id={anchorFor(c.name)} tabIndex={-1} className="outline-none">{c.name}</h2>
            {/* Notes are rendered as text nodes only; release bodies are never injected as HTML. */}
            <ul>{c.items.map((it) => <li key={it}>{it}</li>)}</ul>
          </section>
        ))}
      </div>

      <nav aria-label="Versi lain" className="mt-10 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
        {older ? (
          <Link to={`/changelog/${older.version}`} className="flex min-h-11 flex-col rounded-lg border border-line bg-surface p-4 hover:border-control">
            <span className="flex items-center gap-1 text-caption text-muted"><ArrowLeft aria-hidden className="size-4" />Versi sebelumnya</span>
            <span className="mt-1 font-semibold">v{older.version}: {older.title}</span>
          </Link>
        ) : <span />}
        {newer && (
          <Link to={`/changelog/${newer.version}`} className="flex min-h-11 flex-col items-end rounded-lg border border-line bg-surface p-4 text-right hover:border-control">
            <span className="flex items-center gap-1 text-caption text-muted">Versi berikutnya<ArrowRight aria-hidden className="size-4" /></span>
            <span className="mt-1 font-semibold">v{newer.version}: {newer.title}</span>
          </Link>
        )}
      </nav>
      <ButtonLink to="/changelog" variant="tertiary" className="mt-4" icon={<ArrowLeft aria-hidden className="size-4" />}>Kembali ke changelog</ButtonLink>
    </div>
  );
}
