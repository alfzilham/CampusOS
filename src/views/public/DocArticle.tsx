// P03 /docs/:slug: breadcrumb, H1, status, blocks, TOC (sticky with active heading on desktop, accordion below), prev/next.
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "@/lib/router";
import { ArrowLeft, ArrowRight, FileQuestion, History } from "lucide-react";
import { docBySlug, docs, type DocBlock } from "../../lib/docs";
import { useDocumentTitle } from "../../lib/hooks";
import { Accordion, Alert, Breadcrumb, EmptyState } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { DocStatus, DocsNavButton, DocsSidebar, categoryId } from "../../components/docs/DocsNav";

function Block({ b }: { b: DocBlock }) {
  if (b.type === "p") return <p>{b.text}</p>;
  if (b.type === "steps") return <ol>{b.items.map((t) => <li key={t}>{t}</li>)}</ol>;
  if (b.type === "list") return <ul>{b.items.map((t) => <li key={t}>{t}</li>)}</ul>;
  return <div className="mt-4"><Alert tone={b.tone} title={b.title}>{b.text}</Alert></div>;
}

function useActiveHeading(ids: string[]) {
  const key = ids.join("|");
  const [selection, setSelection] = useState({ key, active: ids[0] });
  const active = selection.key === key ? selection.active : ids[0];
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setSelection({ key, active: hit.target.id });
      },
      { rootMargin: "-88px 0px -65% 0px" },
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids, key]);
  return active;
}

function TocLinks({ sections, active }: { sections: { id: string; heading: string }[]; active?: string }) {
  return (
    <ul className="flex flex-col">
      {sections.map((s) => (
        <li key={s.id}>
          <a href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined}
            className={`flex min-h-11 items-center border-l-2 py-1.5 pl-3 text-label hover:text-ink ${active === s.id ? "border-primary font-semibold text-primary" : "border-line text-muted"}`}>
            {s.heading}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function DocArticle() {
  const { slug = "" } = useParams();
  const doc = docBySlug(slug);
  useDocumentTitle(doc?.title ?? "Panduan tidak ditemukan");
  const sectionIds = useMemo(() => doc?.sections.map((s) => s.id) ?? [], [doc]);
  const active = useActiveHeading(sectionIds);

  if (!doc)
    return (
      <div className="mx-auto max-w-[760px] px-4 py-10 md:px-6">
        <Breadcrumb items={[{ label: "Dokumentasi", to: "/docs" }, { label: "Tidak ditemukan" }]} />
        <h1 className="sr-only">Panduan tidak ditemukan</h1>
        <EmptyState icon={<FileQuestion />} title="Panduan tidak ditemukan" action={<ButtonLink to="/docs">Kembali ke dokumentasi</ButtonLink>}>
          Alamat &quot;{slug}&quot; tidak cocok dengan panduan mana pun. Mungkin panduannya sudah dipindahkan atau alamatnya salah ketik.
        </EmptyState>
      </div>
    );

  const i = docs.indexOf(doc);
  const prev = docs[i - 1], next = docs[i + 1];

  return (
    <div className="mx-auto flex max-w-[1200px] gap-8 px-4 py-8 md:px-6 md:py-10">
      <DocsSidebar from="md" />
      <article className="min-w-0 max-w-[760px] flex-1">
        <div className="mb-4"><DocsNavButton from="md" /></div>
        <Breadcrumb items={[{ label: "Dokumentasi", to: "/docs" }, { label: doc.category, to: `/docs#${categoryId(doc.category)}` }, { label: doc.title }]} />
        <h1 className="text-h1 font-bold md:text-[34px] md:leading-[42px]">{doc.title}</h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DocStatus status={doc.status} />
          <span className="text-caption text-muted">{doc.category}</span>
        </div>
        <p className="mt-3 text-[17px] leading-[27px] text-muted">{doc.summary}</p>

        {doc.sections.length > 1 && (
          <div className="mt-6 rounded-lg border border-line bg-surface px-4 xl:hidden">
            <Accordion title="Di halaman ini" headingLevel={2}>
              <TocLinks sections={doc.sections} />
            </Accordion>
          </div>
        )}

        <div className="prose-doc">
          {doc.sections.map((s) => (
            <section key={s.id} aria-labelledby={s.id}>
              <h2 id={s.id} tabIndex={-1} className="outline-none">
                <a href={`#${s.id}`} className="!text-ink !no-underline hover:!underline">{s.heading}</a>
              </h2>
              {s.blocks.map((b, k) => <Block key={k} b={b} />)}
            </section>
          ))}
        </div>

        <p className="mt-10 flex flex-wrap items-center gap-2 border-t border-line pt-6 text-label text-muted">
          <History aria-hidden className="size-4" />
          Perubahan fitur dicatat di <Link to="/changelog" className="font-semibold text-primary underline underline-offset-2">Changelog</Link>.
        </p>

        <nav aria-label="Panduan sebelumnya dan berikutnya" className="mt-6 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link to={`/docs/${prev.slug}`} className="flex min-h-11 flex-col rounded-lg border border-line bg-surface p-4 hover:border-control">
              <span className="flex items-center gap-1 text-caption text-muted"><ArrowLeft aria-hidden className="size-4" />Sebelumnya</span>
              <span className="mt-1 font-semibold">{prev.title}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link to={`/docs/${next.slug}`} className="flex min-h-11 flex-col items-end rounded-lg border border-line bg-surface p-4 text-right hover:border-control">
              <span className="flex items-center gap-1 text-caption text-muted">Berikutnya<ArrowRight aria-hidden className="size-4" /></span>
              <span className="mt-1 font-semibold">{next.title}</span>
            </Link>
          )}
        </nav>
      </article>

      <aside aria-labelledby="toc-title" className="sticky top-20 hidden max-h-[calc(100dvh-96px)] w-[220px] shrink-0 self-start overflow-y-auto xl:block">
        <h2 id="toc-title" className="mb-2 text-caption font-bold tracking-wide text-muted uppercase">Di halaman ini</h2>
        <TocLinks sections={doc.sections} active={active} />
      </aside>
    </div>
  );
}
