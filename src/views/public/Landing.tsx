// P01 "/": hero + real-markup product preview, benefits, feature walkthrough, steps, FAQ, final CTA (WIREFRAME §2).
import {
  ArrowRight, BellRing, BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, Clock, Download, FileText,
  LogIn, ScrollText, Users, WifiOff, type LucideIcon,
} from "lucide-react";
import { courseById, events, faqs, tasks } from "../../lib/fixtures";
import { DEMO_NOW, longDate, relative, sameDay, shortDate, time } from "../../lib/format";
import { useDemo } from "../../lib/demo";
import { useDocumentTitle } from "../../lib/hooks";
import { Accordion, DemoTag } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { AndroidDownloadCard } from "../../components/public/AndroidDownloadCard";

const today = events.filter((e) => e.kind !== "tugas" && sameDay(e.startsAt, DEMO_NOW)).sort((a, b) => +a.startsAt - +b.startsAt);
const upcoming = tasks.filter((t) => t.status === "assigned" && t.dueAt && t.dueAt > DEMO_NOW).sort((a, b) => +a.dueAt! - +b.dueAt!).slice(0, 3);
const soonMs = 3 * 86_400_000;

/** Compact Beranda built from the same fixtures the app uses. Presentational only: no links or controls inside. */
function ProductPreview() {
  const now = today.find((e) => e.startsAt <= DEMO_NOW && (e.endsAt ?? e.startsAt) > DEMO_NOW);
  return (
    <figure className="relative mx-auto w-full max-w-[400px]">
      <div className="rounded-[28px] border-[6px] border-ink/90 bg-bg p-3 shadow-overlay">
        <div className="on-forest rounded-xl bg-forest p-4 text-white">
          <p className="text-caption text-on-forest-muted">{longDate(DEMO_NOW)}</p>
          <p className="mt-0.5 text-h3 font-bold">Selamat pagi, Mahasiswa Demo</p>
          {now && (
            <div className="mt-3 rounded-md bg-white/10 p-3">
              <p className="flex items-center gap-1.5 text-caption font-semibold text-yellow"><Clock aria-hidden className="size-3.5" />Sedang berlangsung</p>
              <p className="mt-0.5 text-label font-bold">{now.title}</p>
              <p className="text-caption text-on-forest-muted tabular">{time(now.startsAt)}–{time(now.endsAt!)} · {now.room}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-yellow px-2.5 py-0.5 text-caption font-bold text-forest">
                <ClipboardCheck aria-hidden className="size-3.5" />Absensi dibuka sampai {time(now.endsAt!)}
              </p>
            </div>
          )}
        </div>

        <p className="mt-4 mb-2 px-1 text-label font-bold">Jadwal hari ini</p>
        <ul className="flex flex-col gap-1.5">
          {today.map((e) => {
            const live = e === now;
            return (
              <li key={e.id} className="flex items-center gap-3 rounded-md border border-line bg-surface p-2.5">
                <span className="w-11 text-label font-bold tabular">{time(e.startsAt)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-label font-semibold">{e.title}</span>
                  <span className="block text-caption text-muted">{e.room ?? "Daring"}</span>
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 text-caption font-semibold ${live ? "bg-green-soft text-primary" : "bg-subtle text-muted"}`}>
                  {live ? <CheckCircle2 aria-hidden className="size-3" /> : <Clock aria-hidden className="size-3" />}{live ? "Sekarang" : "Berikutnya"}
                </span>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 mb-2 px-1 text-label font-bold">Tugas terdekat</p>
        <ul className="flex flex-col gap-1.5">
          {upcoming.map((t) => {
            const soon = +t.dueAt! - +DEMO_NOW < soonMs;
            return (
              <li key={t.id} className="flex items-center gap-3 rounded-md border border-line bg-surface p-2.5">
                <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-md bg-subtle text-primary"><FileText className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-label font-semibold">{t.title}</span>
                  <span className="block truncate text-caption text-muted">{courseById(t.courseId)?.code} · {shortDate(t.dueAt!)}</span>
                </span>
                <span className={`rounded-full px-2 text-caption font-semibold whitespace-nowrap ${soon ? "bg-yellow-soft text-yellow-ink" : "bg-subtle text-muted"}`}>{relative(t.dueAt!)}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <figcaption className="mt-3 flex items-center justify-center gap-2 text-caption text-muted">
        <DemoTag />Tampilan Beranda dengan data contoh
      </figcaption>
    </figure>
  );
}

/** Notebook rule lines behind a section, drawn with CSS only. */
const ruled = "bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,var(--color-line)_31px,var(--color-line)_32px)]";

const benefits: { Icon: LucideIcon; title: string; text: string; detail: string }[] = [
  { Icon: CalendarDays, title: "Jadwal", text: "Kelas hari ini berurutan menurut jam, lengkap dengan ruang dan status sedang berlangsung.", detail: "Kalender mingguan menyatukan kuliah, praktikum dan tenggat." },
  { Icon: ClipboardList, title: "Tugas", text: "Tugas dikelompokkan menurut tenggat. Yang mendekati batas waktu diberi penanda kuning.", detail: "Tugas tanpa tenggat tidak pernah dianggap terlambat." },
  { Icon: ClipboardCheck, title: "Absensi", text: "Lihat apakah waktu absensi sudah dibuka, dan sampai jam berapa.", detail: "Di prototipe, hasil absensi hanya simulasi dan berlabel demo." },
];

const features: { id: string; label: string; title: string; text: string; items: { Icon: LucideIcon; text: string }[] }[] = [
  { id: "akademik", label: "Akademik", title: "Dokumen dan jadwal semester di satu menu", text: "Pilih semester sekali, lalu cari mata kuliah di jadwal, RPS dan kontrak kuliah.",
    items: [{ Icon: CalendarDays, text: "Jadwal semester dengan pencarian" }, { Icon: ScrollText, text: "RPS dan kontrak kuliah terpisah" }, { Icon: ClipboardCheck, text: "Menu asisten lab untuk akun yang berhak" }] },
  { id: "kelas", label: "Kelas", title: "Kelas, peserta dan tugas saling terhubung", text: "Dari kartu kelas, buka peserta, rekap presensi contoh dan tugas yang terkait.",
    items: [{ Icon: BookOpen, text: "Kelas aktif dan arsip" }, { Icon: Users, text: "Daftar peserta dengan pencarian" }, { Icon: FileText, text: "Lampiran dan komentar tugas" }] },
  { id: "pwa", label: "PWA", title: "Terasa seperti aplikasi di ponsel", text: "Pasang ke layar utama. Saat offline, data contoh terakhir tetap terbaca dan tombol yang perlu koneksi dinonaktifkan dengan alasan.",
    items: [{ Icon: Download, text: "Pasang di Android, iPhone dan desktop" }, { Icon: WifiOff, text: "Status offline yang jelas" }, { Icon: BellRing, text: "Banner saat versi baru tersedia" }] },
];

const steps = [
  { title: "Masuk", text: "Pilih akun demo Mahasiswa atau Asisten. Tidak perlu akun kampus." },
  { title: "Pilih semester atau kelas", text: "Periode aktif sudah terpilih. Ganti bila ingin melihat semester lain." },
  { title: "Pantau", text: "Cek jadwal, absensi dan tugas terdekat dari Beranda setiap hari." },
];

export default function Landing() {
  useDocumentTitle("Ruang akademik mahasiswa");
  const { user } = useDemo();
  const appTo = user ? "/app" : "/login";

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className={`pointer-events-none absolute inset-y-0 left-0 hidden w-1/2 opacity-60 lg:block ${ruled}`} />
        <div className="relative mx-auto grid max-w-[1200px] grid-cols-[minmax(0,1fr)] items-center gap-10 px-4 py-10 md:px-6 md:py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14 lg:py-20">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full bg-yellow-soft px-3 py-1 text-label font-semibold text-yellow-ink">
              <BookOpen aria-hidden className="size-4" />Ruang akademik mahasiswa
            </p>
            <h1 className="mt-4 text-display font-extrabold tracking-[-0.02em] md:text-[44px] md:leading-[52px] lg:text-[56px] lg:leading-[62px]">
              Jadwal, tugas dan absensi kuliah dalam <span className="underline decoration-yellow decoration-[6px] underline-offset-[6px]">satu halaman</span>.
            </h1>
            <p className="mt-4 max-w-[52ch] text-[17px] leading-[27px] text-muted">
              CampusOS merangkum kelas hari ini, tugas terdekat dan dokumen akademik untuk mahasiswa Universitas Syiah Kuala. Ini prototipe dengan data contoh.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink to={appTo} size="lg" icon={<LogIn aria-hidden className="size-5" />}>Buka aplikasi</ButtonLink>
              <ButtonLink to="/docs" size="lg" variant="secondary">Lihat panduan</ButtonLink>
            </div>
            <p className="mt-4 text-caption text-muted">Prototipe independen. Bukan aplikasi resmi kampus.</p>
          </div>
          <ProductPreview />
        </div>
      </section>

      {/* Benefits */}
      <section aria-labelledby="manfaat" className="mx-auto max-w-[1200px] px-4 py-14 md:px-6 lg:py-20">
        <h2 id="manfaat" className="max-w-[24ch] text-h1 font-bold md:text-[32px] md:leading-[40px]">Tiga hal yang paling sering dicek sebelum kuliah</h2>
        <ol className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {benefits.map(({ Icon, title, text, detail }, i) => (
            <li key={title} className="min-w-0 border-t-2 border-ink pt-5">
              <div className="flex items-center gap-3">
                <span className="text-caption font-bold text-muted tabular">0{i + 1}</span>
                <Icon aria-hidden className="size-6 text-primary" />
                <h3 className="text-h2 font-bold">{title}</h3>
              </div>
              <p className="mt-3 text-body">{text}</p>
              <p className="mt-2 text-label text-muted">{detail}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Feature walkthrough */}
      <section id="fitur" tabIndex={-1} aria-labelledby="fitur-judul" className="scroll-mt-20 border-y border-line bg-surface outline-none">
        <div className="mx-auto max-w-[1200px] px-4 py-14 md:px-6 lg:py-20">
          <p className="text-label font-semibold text-primary">Fitur</p>
          <h2 id="fitur-judul" className="mt-1 text-h1 font-bold md:text-[32px] md:leading-[40px]">Yang ada di dalam aplikasi</h2>
          <div className="mt-10 flex flex-col gap-12">
            {features.map((f, i) => (
              <article key={f.id} aria-labelledby={`fitur-${f.id}`} className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-12">
                <div className={`min-w-0 ${i % 2 ? "md:order-2" : ""}`}>
                  <p className="text-caption font-bold tracking-wide text-muted uppercase">{f.label}</p>
                  <h3 id={`fitur-${f.id}`} className="mt-1 text-h2 font-bold md:text-[24px] md:leading-[32px]">{f.title}</h3>
                  <p className="mt-2 max-w-[52ch] text-body text-muted">{f.text}</p>
                </div>
                <ul className={`min-w-0 rounded-lg border border-line bg-bg p-2 ${ruled}`}>
                  {f.items.map(({ Icon, text }) => (
                    <li key={text} className="flex min-h-14 items-center gap-3 rounded-md px-3 py-2">
                      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary"><Icon className="size-5" /></span>
                      <span className="text-body font-medium">{text}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" tabIndex={-1} aria-labelledby="cara-judul" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-14 outline-none md:px-6 lg:py-20">
        <p className="text-label font-semibold text-primary">Cara menggunakan</p>
        <h2 id="cara-judul" className="mt-1 text-h1 font-bold md:text-[32px] md:leading-[40px]">Mulai dalam tiga langkah</h2>
        <ol className="relative mt-8 grid gap-6 md:grid-cols-3">
          <span aria-hidden className="absolute top-5 right-[16%] left-[16%] hidden h-0.5 bg-line md:block" />
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
              <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-bg text-label font-bold text-primary tabular">{i + 1}</span>
              <div>
                <h3 className="text-h3 font-bold">{s.title}</h3>
                <p className="mt-1 max-w-[34ch] text-label text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="mx-auto grid max-w-[1200px] gap-8 px-4 pb-14 md:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:pb-20">
        <div>
          <h2 id="faq" className="text-h1 font-bold md:text-[32px] md:leading-[40px]">Pertanyaan umum</h2>
          <p className="mt-2 text-body text-muted">Jawaban lengkap ada di dokumentasi.</p>
        </div>
        <div className="rounded-lg border border-line bg-surface px-4 md:px-5">
          {faqs.map((f) => <Accordion key={f.q} title={f.q}><p className="max-w-[65ch] text-body text-muted">{f.a}</p></Accordion>)}
        </div>
      </section>

      <div className="py-8 md:py-10"><AndroidDownloadCard /></div>

      {/* Final CTA */}
      <section aria-labelledby="cta" className="border-t border-line bg-green-soft">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-5 px-4 py-12 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <h2 id="cta" className="text-h1 font-bold">Coba dengan akun demo</h2>
            <p className="mt-1 text-body text-muted">Tidak perlu akun kampus. Semua data adalah contoh.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink to={appTo} size="lg" icon={<ArrowRight aria-hidden className="size-5" />}>Buka aplikasi</ButtonLink>
            <ButtonLink to="/docs/mulai" size="lg" variant="secondary">Baca panduan mulai</ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
