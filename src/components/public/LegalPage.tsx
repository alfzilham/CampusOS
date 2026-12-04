import type { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-[840px] px-4 py-10 md:px-6 md:py-14">
      <p className="text-label font-semibold text-primary">Informasi hukum</p>
      <h1 className="mt-2 text-display font-bold">{title}</h1>
      <p className="mt-3 text-label text-muted">Terakhir diperbarui: {updated}</p>
      <div className="prose-doc mt-8">{children}</div>
    </article>
  );
}
