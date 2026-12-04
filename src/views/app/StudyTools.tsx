import { useState, type FormEvent } from "react";
import { BookOpen, CheckCircle2, CircleAlert, Image as ImageIcon, Layers, ListChecks, NotebookPen, RotateCcw, ShieldAlert, Sparkles, type LucideIcon } from "lucide-react";
import { PageHeader, Alert, DemoTag, SkeletonList, ErrorState, EmptyState, Badge } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextArea } from "../../components/ui/forms";
import { Dialog } from "../../components/ui/overlay";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { studyTools, type StudyTool } from "../../lib/fixtures";
import { useRetry } from "../../components/more/useRetry";

const icons: Record<string, LucideIcon> = { Sparkles, ListChecks, Layers, BookOpen, Image: ImageIcon, NotebookPen };

const cards = [
  { front: "Gerbang AND", back: "Keluaran 1 hanya jika semua masukan bernilai 1." },
  { front: "Gerbang XOR", back: "Keluaran 1 jika jumlah masukan bernilai 1 ganjil." },
  { front: "Hukum De Morgan", back: "NOT (A AND B) sama dengan (NOT A) OR (NOT B)." },
];
const quiz = [
  { q: "Berapa keluaran gerbang NAND jika A = 1 dan B = 1?", options: ["0", "1"], answer: "0", why: "NAND adalah kebalikan AND. 1 AND 1 = 1, jadi NAND = 0." },
  { q: "Gerbang mana yang keluarannya 1 hanya jika kedua masukan berbeda?", options: ["OR", "XOR", "NOR"], answer: "XOR", why: "XOR bernilai 1 ketika masukan berbeda." },
];

function Flashcards() {
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const c = cards[i];
  return (
    <div>
      <p className="mb-2 text-caption text-muted tabular" aria-live="polite">Kartu {i + 1} dari {cards.length}</p>
      <button type="button" onClick={() => setFlip((f) => !f)} aria-label={flip ? `Jawaban: ${c.back}. Ketuk untuk melihat istilah.` : `Istilah: ${c.front}. Ketuk untuk melihat jawaban.`}
        className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-lg border border-line bg-subtle p-5 text-center hover:border-control">
        <span className="text-caption font-semibold text-muted">{flip ? "Jawaban" : "Istilah"}</span>
        <span className={flip ? "text-body" : "text-h2 font-bold"}>{flip ? c.back : c.front}</span>
      </button>
      <div className="mt-3 flex justify-between gap-2">
        <Button variant="secondary" size="sm" disabled={i === 0} onClick={() => { setI(i - 1); setFlip(false); }}>Sebelumnya</Button>
        <Button variant="secondary" size="sm" disabled={i === cards.length - 1} onClick={() => { setI(i + 1); setFlip(false); }}>Berikutnya</Button>
      </div>
    </div>
  );
}

function Quiz() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  if (i >= quiz.length)
    return (
      <div className="py-4 text-center">
        <p className="text-h3 font-bold tabular">Skor contoh: {score} dari {quiz.length}</p>
        <Button variant="secondary" className="mt-4" icon={<RotateCcw aria-hidden className="size-4" />} onClick={() => { setI(0); setPick(null); setScore(0); }}>Ulangi kuis contoh</Button>
      </div>
    );
  const item = quiz[i];
  const right = pick === item.answer;
  return (
    <fieldset>
      <legend className="mb-1 text-caption text-muted tabular">Soal {i + 1} dari {quiz.length}</legend>
      <p className="mb-3 text-body font-semibold">{item.q}</p>
      <div className="flex flex-col gap-2">
        {item.options.map((o) => (
          <button key={o} type="button" disabled={!!pick} aria-pressed={pick === o} onClick={() => { setPick(o); if (o === item.answer) setScore((s) => s + 1); }}
            className={`min-h-12 rounded-md border px-4 text-left text-label font-semibold ${pick === o ? (right ? "border-primary bg-green-soft" : "border-danger bg-danger-soft") : "border-control bg-surface hover:bg-subtle disabled:text-muted"}`}>
            {o}
          </button>
        ))}
      </div>
      {pick && (
        <div className="mt-3" role="status">
          <p className={`flex items-center gap-1.5 text-label font-bold ${right ? "text-primary" : "text-danger"}`}>
            {right ? <CheckCircle2 aria-hidden className="size-4" /> : <CircleAlert aria-hidden className="size-4" />}{right ? "Benar" : `Belum tepat. Jawaban: ${item.answer}`}
          </p>
          <p className="text-label text-muted">{item.why}</p>
          <Button size="sm" className="mt-3" onClick={() => { setI(i + 1); setPick(null); }}>{i === quiz.length - 1 ? "Lihat skor" : "Soal berikutnya"}</Button>
        </div>
      )}
    </fieldset>
  );
}

const outline = ["Bab 1. Sistem bilangan biner dan heksadesimal", "Bab 2. Gerbang logika dasar dan tabel kebenaran", "Bab 3. Aljabar Boolean dan Hukum De Morgan", "Bab 4. Penyederhanaan dengan peta Karnaugh", "Bab 5. Rangkaian kombinasional: penjumlah dan multiplekser"];

function Preview({ tool }: { tool: StudyTool }) {
  switch (tool.id) {
    case "flashcard": return <Flashcards />;
    case "kuis": return <Quiz />;
    case "panduan":
      return <ol className="flex list-decimal flex-col gap-2 pl-5 text-label">{outline.map((o) => <li key={o}>{o}</li>)}</ol>;
    case "bantu":
      return (
        <div className="flex flex-col gap-2 text-label">
          <p className="self-end rounded-lg rounded-br-sm bg-primary px-3.5 py-2.5 text-on-primary">Apa beda rangkaian kombinasional dan sekuensial?</p>
          <p className="max-w-[90%] rounded-lg rounded-bl-sm border border-line bg-surface px-3.5 py-2.5">Rangkaian kombinasional hanya bergantung pada masukan saat ini. Rangkaian sekuensial juga bergantung pada keadaan sebelumnya karena memiliki memori, misalnya flip-flop.</p>
          <p className="text-caption text-muted">Jawaban di atas ditulis tangan sebagai contoh, bukan hasil AI.</p>
        </div>
      );
    case "notebook":
      return <ul className="flex flex-col gap-2 text-label">{["Catatan pertemuan 12: peta Karnaugh", "Ringkasan praktikum 5", "Daftar istilah penting"].map((n) => <li key={n} className="rounded-md border border-line p-3 font-semibold">{n}</li>)}</ul>;
    default:
      return (
        <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-control bg-subtle p-5 text-center">
          <ImageIcon aria-hidden className="size-8 text-muted" />
          <p className="text-label font-semibold">Contoh permintaan: “Diagram gerbang AND dengan dua masukan”</p>
          <p className="text-caption text-muted">Tidak ada gambar yang dibuat di prototipe.</p>
        </div>
      );
  }
}

export default function StudyTools() {
  const view = useViewState();
  const retry = useRetry();
  const { online, toast } = useDemo();
  const mock = useMockAction();
  const [tool, setTool] = useState<StudyTool | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);

  const header = <PageHeader title="Alat belajar" description="Pratinjau alat bantu belajar. Tidak ada AI yang benar-benar berjalan; materi tidak dikirim ke layanan AI." actions={<DemoTag>Pratinjau</DemoTag>} />;
  if (view === "loading") return <div className="mx-auto max-w-[1100px]">{header}<SkeletonList rows={3} label="Memuat alat belajar" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[1100px]">{header}<ErrorState title="Alat belajar belum dapat dimuat" onRetry={retry} /></div>;
  const tools = view === "empty" ? [] : studyTools;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (msg.trim().length < 5) { setErr("Tulis masukan minimal 5 karakter."); return; }
    setErr(""); setSending(true);
    try { await mock(true); setMsg(""); toast("Masukan terkirim (demo).", "success"); }
    catch { setErr(online ? "Masukan belum terkirim. Coba lagi." : "Anda offline. Masukan belum terkirim."); }
    finally { setSending(false); }
  };

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col gap-8">
      {header}
      <Alert tone="info" title="Ini pratinjau, bukan generator">Setiap alat menampilkan contoh statis tentang Logika Digital agar Anda bisa melihat bentuknya. Integrasi AI belum diputuskan.</Alert>

      <section aria-labelledby="alat">
        <h2 id="alat" className="mb-3 text-h2 font-bold">Pilih alat</h2>
        {tools.length === 0 ? (
          <EmptyState icon={<Sparkles />} title="Belum ada alat belajar">Alat akan muncul setelah kebijakan penggunaan AI ditetapkan.</EmptyState>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-3">
            {tools.map((t) => {
              const Icon = icons[t.icon] ?? Sparkles;
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => setTool(t)} className="flex h-full w-full items-start gap-3 rounded-lg border border-line bg-surface p-4 text-left hover:bg-subtle">
                    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary"><Icon className="size-5" /></span>
                    <span className="min-w-0">
                      <span className="block text-label font-bold">{t.title}</span>
                      <span className="block text-label text-muted">{t.description}</span>
                      <Badge className="mt-2">Lihat contoh</Badge>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="literasi" className="rounded-lg border border-line bg-surface p-5">
        <h2 id="literasi" className="mb-3 flex items-center gap-2 text-h2 font-bold"><ShieldAlert aria-hidden className="size-6 text-primary" />Literasi AI</h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-body">
          <li>Periksa ulang setiap jawaban AI dengan buku ajar atau catatan dosen.</li>
          <li>Jangan memasukkan data pribadi, nilai atau materi yang tidak boleh dibagikan.</li>
          <li>Cantumkan penggunaan AI sesuai aturan mata kuliah.</li>
        </ol>
      </section>

      <section aria-labelledby="masukan" className="max-w-[720px]">
        <h2 id="masukan" className="mb-1 text-h2 font-bold">Masukan</h2>
        <p className="mb-3 text-label text-muted">Alat apa yang paling Anda butuhkan? Masukan hanya disimulasikan.</p>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <Field label="Masukan Anda" error={err}>
            {(a) => <TextArea id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} value={msg} onChange={(e) => setMsg(e.target.value)} />}
          </Field>
          <Button type="submit" className="self-start" loading={sending} disabled={!online} disabledReason="Perlu koneksi internet">Kirim masukan</Button>
        </form>
      </section>

      <Dialog open={!!tool} onClose={() => setTool(null)} variant="sheet" title={tool?.title ?? ""} description={tool?.description} footer={<Button onClick={() => setTool(null)}>Tutup</Button>}>
        {tool && <>
          <div className="mb-3 flex flex-wrap gap-2"><DemoTag>Contoh</DemoTag><Badge>Logika Digital</Badge></div>
          <Preview tool={tool} />
        </>}
      </Dialog>
    </div>
  );
}
