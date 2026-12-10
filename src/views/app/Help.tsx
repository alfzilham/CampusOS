import { useState } from "react";
import { Link } from "@/lib/router";
import { ChevronRight, FileText, HelpCircle, Mail, SearchX } from "lucide-react";
import { PageHeader, Accordion, EmptyState } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { SearchInput } from "../../components/ui/forms";
import { faqs, SUPPORT_EMAIL } from "../../lib/help";
import { docs } from "../../lib/docs";

export default function Help() {
  const [q, setQ] = useState("");
  const header = <PageHeader title="Bantuan" description="Jawaban singkat, panduan lengkap dan cara menghubungi kami." />;
  const term = q.trim().toLowerCase();
  const faqRows = faqs.filter((f) => (f.q + " " + f.a).toLowerCase().includes(term));
  const docRows = docs.filter((d) => (d.title + " " + d.summary).toLowerCase().includes(term));
  const shownDocs = term ? docRows : docRows.slice(0, 6);

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-8">
      {header}
      <SearchInput label="Cari bantuan" value={q} onChange={setQ} placeholder="Cari pertanyaan atau panduan" />

      {term && faqRows.length === 0 && docRows.length === 0 ? (
        <EmptyState icon={<SearchX />} title={`Tidak ada hasil untuk “${q}”`} action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>}>
          Coba kata lain, atau hubungi kami lewat email di bawah.
        </EmptyState>
      ) : (
        <>
          <section aria-labelledby="faq">
            <h2 id="faq" className="mb-2 text-h2 font-bold">Pertanyaan umum</h2>
            {faqRows.length === 0 ? (
              <EmptyState icon={<HelpCircle />} title={term ? "Tidak ada pertanyaan yang cocok" : "Belum ada pertanyaan umum"} />
            ) : (
              <div className="rounded-lg border border-line bg-surface px-4 md:px-5">
                {faqRows.map((f) => <Accordion key={f.q} title={f.q} defaultOpen={!!term}><p className="max-w-[70ch] text-body text-muted">{f.a}</p></Accordion>)}
              </div>
            )}
          </section>

          <section aria-labelledby="panduan">
            <div className="mb-3 flex items-end justify-between gap-3">
              <h2 id="panduan" className="text-h2 font-bold">Panduan</h2>
              <Link to="/docs" className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 -mr-2 text-label font-semibold text-primary hover:bg-green-soft">Semua dokumentasi<ChevronRight aria-hidden className="size-4" /></Link>
            </div>
            {shownDocs.length === 0 ? <p className="text-label text-muted">Tidak ada panduan yang cocok.</p> : (
              <ul className="grid gap-2 md:grid-cols-2">
                {shownDocs.map((d) => (
                  <li key={d.slug}>
                    <Link to={`/docs/${d.slug}`} className="flex h-full items-start gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-subtle">
                      <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                      <span className="min-w-0">
                        <span className="block text-label font-semibold">{d.title}</span>
                        <span className="block text-caption text-muted">{d.summary}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <section aria-labelledby="kontak" className="max-w-[720px] rounded-lg border border-line bg-surface p-5">
        <h2 id="kontak" className="mb-1 text-h2 font-bold">Hubungi kami</h2>
        <p className="mb-4 text-label text-muted">Laporkan masalah, data yang terlihat salah atau usulan fitur lewat email. Jangan menulis kata sandi. Untuk nilai dan jadwal, hubungi dosen atau admin program studi.</p>
        <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Bantuan CampusOS")}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-label font-semibold text-on-primary hover:brightness-95"><Mail aria-hidden className="size-5" />{SUPPORT_EMAIL}</a>
      </section>
    </div>
  );
}
