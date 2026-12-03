import { useState, type FormEvent } from "react";
import { Link } from "@/lib/router";
import { CheckCircle2, ChevronRight, FileText, HelpCircle, SearchX } from "lucide-react";
import { PageHeader, Accordion, Alert, EmptyState, ErrorState, SkeletonList, DemoTag } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Combobox, Field, SearchInput, TextArea } from "../../components/ui/forms";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { faqs } from "../../lib/fixtures";
import { docs } from "../../lib/docs";
import { useRetry } from "../../components/more/useRetry";

const categories = [
  { value: "masalah", label: "Ada yang tidak berfungsi" },
  { value: "usulan", label: "Usulan fitur" },
  { value: "data", label: "Data terlihat salah" },
  { value: "lain", label: "Lainnya" },
];

export default function Help() {
  const view = useViewState();
  const retry = useRetry();
  const { online } = useDemo();
  const mock = useMockAction();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [errors, setErrors] = useState<{ cat?: string; msg?: string }>({});
  const [phase, setPhase] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [fail, setFail] = useState(false);

  const header = <PageHeader title="Bantuan" description="Jawaban singkat, panduan lengkap dan formulir masukan." />;
  if (view === "loading") return <div className="mx-auto max-w-[860px]">{header}<SkeletonList rows={4} label="Memuat bantuan" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[860px]">{header}<ErrorState title="Bantuan belum dapat dimuat" onRetry={retry} /></div>;

  const term = q.trim().toLowerCase();
  const faqRows = view === "empty" ? [] : faqs.filter((f) => (f.q + " " + f.a).toLowerCase().includes(term));
  const docRows = view === "empty" ? [] : docs.filter((d) => (d.title + " " + d.summary).toLowerCase().includes(term));
  const shownDocs = term ? docRows : docRows.slice(0, 6);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = { cat: cat ? undefined : "Pilih kategori masukan.", msg: msg.trim().length < 10 ? "Tulis pesan minimal 10 karakter." : undefined };
    setErrors(next);
    if (next.cat || next.msg) return;
    setPhase("sending");
    try { await mock(true, { fail }); setPhase("sent"); setMsg(""); setCat(null); }
    catch { setPhase("failed"); }
  };

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-8">
      {header}
      <SearchInput label="Cari bantuan" value={q} onChange={setQ} placeholder="Cari pertanyaan atau panduan" />

      {term && faqRows.length === 0 && docRows.length === 0 ? (
        <EmptyState icon={<SearchX />} title={`Tidak ada hasil untuk “${q}”`} action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>}>
          Coba kata lain, atau kirim pertanyaan lewat formulir di bawah.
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

      <section aria-labelledby="form-masukan" className="max-w-[720px]">
        <div className="mb-1 flex flex-wrap items-center gap-2"><h2 id="form-masukan" className="text-h2 font-bold">Kirim masukan</h2><DemoTag>Simulasi</DemoTag></div>
        <p className="mb-4 text-label text-muted">Pesan tidak dikirim ke siapa pun. Jangan menulis kata sandi atau data pribadi.</p>
        {phase === "sent" ? (
          <Alert tone="success" title="Masukan terkirim (demo)" action={<Button variant="secondary" onClick={() => setPhase("idle")}>Kirim masukan lain</Button>}>
            Terima kasih. Di prototipe ini masukan tidak disimpan.
          </Alert>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            {phase === "failed" && (
              <Alert tone="error" urgent title={online ? "Masukan belum terkirim" : "Anda sedang offline"}>
                {online ? "Sumber contoh tidak merespons. Isi formulir tetap ada, silakan coba lagi." : "Isi formulir tetap ada. Kirim lagi setelah koneksi kembali."}
              </Alert>
            )}
            <div>
              <Combobox label="Kategori" value={cat} onChange={(v) => { setCat(v); setErrors((e) => ({ ...e, cat: undefined })); }} options={categories} placeholder="Pilih kategori" />
              {errors.cat && <p className="mt-1.5 text-caption font-semibold text-danger">{errors.cat}</p>}
            </div>
            <Field label="Pesan" error={errors.msg} hint="Minimal 10 karakter.">
              {(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} />}
            </Field>
            <label className="flex min-h-11 items-center gap-3 text-label text-muted">
              <input type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} className="size-5 accent-primary" />
              Alat uji: simulasikan pengiriman gagal
            </label>
            <Button type="submit" className="self-start" loading={phase === "sending"} disabled={!online} disabledReason="Perlu koneksi internet" icon={<CheckCircle2 aria-hidden className="size-5" />}>Kirim masukan</Button>
          </form>
        )}
      </section>
    </div>
  );
}
