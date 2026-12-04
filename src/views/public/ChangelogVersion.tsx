import { Link, useParams } from "@/lib/router";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { useDocumentTitle } from "../../lib/hooks";
import { Breadcrumb, EmptyState } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { SourceNote, anchorFor } from "../../components/public/release";
import type { ChangelogEntry } from "../../lib/changelog";

export default function ChangelogVersion({ entries }: { entries: ChangelogEntry[] }) {
  const { version = "" } = useParams();
  const i = entries.findIndex((item) => item.slug === version);
  const entry = entries[i];
  useDocumentTitle(entry ? `Versi ${entry.version}` : "Versi tidak ditemukan");
  if (!entry) return <div className="mx-auto max-w-[760px] px-4 py-10 md:px-6">
    <Breadcrumb items={[{ label: "Changelog", to: "/changelog" }, { label: "Tidak ditemukan" }]} />
    <h1 className="sr-only">Versi tidak ditemukan</h1>
    <EmptyState icon={<FileQuestion />} title="Versi tidak ditemukan" action={<ButtonLink to="/changelog">Kembali ke changelog</ButtonLink>}>
      Tidak ada catatan rilis untuk versi &quot;{version}&quot;.
    </EmptyState>
  </div>;
  const older = entries[i + 1];
  return <div className="mx-auto max-w-[900px] px-4 py-8 md:px-6 md:py-10">
    <Breadcrumb items={[{ label: "Changelog", to: "/changelog" }, { label: `Versi ${entry.version}` }]} />
    <header className="border-b border-line pb-6">
      <h1 className="mt-2 text-h1 font-bold md:text-[34px] md:leading-[42px]">{entry.version === "Unreleased" ? entry.title : `v${entry.version}: ${entry.title}`}</h1>
      <p className="mt-2 text-body text-muted">{entry.date ? <>Diterbitkan <time dateTime={entry.date}>{entry.date}</time></> : "Belum dirilis"}</p>
      <div className="mt-2"><SourceNote /></div>
      <nav aria-label="Kategori di versi ini" className="mt-4"><ul className="flex flex-wrap gap-2">
        {entry.categories.map((c) => <li key={c.name}><a href={`#${anchorFor(c.name)}`} className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-3 text-label font-semibold hover:bg-subtle">{c.name} <span className="ml-1.5 text-muted tabular">{c.items.length}</span></a></li>)}
      </ul></nav>
    </header>
    <div className="prose-doc">{entry.categories.map((c) => <section key={c.name} aria-labelledby={anchorFor(c.name)}><h2 id={anchorFor(c.name)} tabIndex={-1} className="outline-none">{c.name}</h2><ul>{c.items.map((it) => <li key={it}>{it}</li>)}</ul></section>)}</div>
    <nav aria-label="Versi lain" className="mt-10 border-t border-line pt-6">{older && <Link to={`/changelog/${older.slug}`} className="flex min-h-11 flex-col rounded-lg border border-line bg-surface p-4 hover:border-control"><span className="flex items-center gap-1 text-caption text-muted"><ArrowLeft aria-hidden className="size-4" />Versi sebelumnya</span><span className="mt-1 font-semibold">{older.version === "Unreleased" ? older.title : `v${older.version}: ${older.title}`}</span></Link>}</nav>
    <ButtonLink to="/changelog" variant="tertiary" className="mt-4" icon={<ArrowLeft aria-hidden className="size-4" />}>Kembali ke changelog</ButtonLink>
  </div>;
}
