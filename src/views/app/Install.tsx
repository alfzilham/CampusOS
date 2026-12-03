import { useState } from "react";
import { CheckCircle2, Download, Globe, Info, MonitorSmartphone, RefreshCw, Smartphone, WifiOff, XCircle } from "lucide-react";
import { PageHeader, Card, Tabs, Accordion, Badge, DemoTag } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { useDemo, useMockAction, type InstallState } from "../../lib/demo";

const status: Record<InstallState, { title: string; text: string; tone: "success" | "info" | "neutral" | "warning"; icon: typeof Globe }> = {
  standalone: { title: "Sudah terpasang", text: "CampusOS berjalan sebagai aplikasi di perangkat ini.", tone: "success", icon: CheckCircle2 },
  installable: { title: "Bisa dipasang", text: "Browser Anda mendukung pemasangan langsung.", tone: "info", icon: Download },
  ios: { title: "Pasang lewat Safari", text: "Di iPhone dan iPad, pemasangan dilakukan dari menu Bagikan di Safari.", tone: "info", icon: Smartphone },
  browser: { title: "Dibuka di browser", text: "Browser belum menawarkan pemasangan. Ikuti petunjuk sesuai perangkat di bawah.", tone: "neutral", icon: Globe },
  unsupported: { title: "Pemasangan tidak didukung", text: "Browser ini tidak mendukung pemasangan aplikasi web. CampusOS tetap bisa dipakai dari browser.", tone: "warning", icon: XCircle },
};

type Platform = "android" | "ios" | "desktop";
const steps: Record<Platform, string[]> = {
  android: ["Buka CampusOS di Chrome.", "Ketuk menu titik tiga di kanan atas.", "Pilih Instal aplikasi atau Tambahkan ke layar utama.", "Konfirmasi dengan Instal."],
  ios: ["Buka CampusOS di Safari.", "Ketuk tombol Bagikan (kotak dengan panah ke atas).", "Gulir lalu pilih Tambahkan ke Layar Utama.", "Ketuk Tambah di kanan atas."],
  desktop: ["Buka CampusOS di Chrome atau Edge.", "Klik ikon pasang di ujung kanan bilah alamat.", "Pilih Instal.", "CampusOS terbuka di jendelanya sendiri."],
};

export default function Install() {
  const { install, setInstall, setUpdateAvailable, toast, online } = useDemo();
  const mock = useMockAction();
  const [platform, setPlatform] = useState<Platform>(install === "ios" ? "ios" : "android");
  const [checking, setChecking] = useState(false);
  const s = status[install];

  const check = async () => {
    setChecking(true);
    try { await mock(true, { ms: 800 }); setUpdateAvailable(true); toast("Pembaruan tersedia (demo). Lihat banner di atas."); }
    catch { toast("Belum bisa memeriksa pembaruan. Periksa koneksi.", "error"); }
    finally { setChecking(false); }
  };

  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-8">
      <PageHeader title="Pasang aplikasi" description="Pasang CampusOS di layar utama agar terbuka seperti aplikasi." />

      <section aria-labelledby="status-pasang" className="rounded-lg bg-forest p-5 text-white md:p-6">
        <div className="flex items-start gap-4">
          <s.icon aria-hidden className="mt-0.5 size-7 shrink-0 text-yellow" />
          <div className="min-w-0 flex-1">
            <p className="text-caption font-semibold text-on-forest-muted">Status perangkat ini</p>
            <h2 id="status-pasang" className="text-h2 font-bold">{s.title}</h2>
            <p className="mt-1 text-label text-on-forest-muted">{s.text}</p>
            <p className="mt-2 text-caption text-on-forest-muted">Status dapat disimulasikan lewat panel demo.</p>
          </div>
        </div>
        {install === "installable" && (
          <Button variant="on-forest" className="mt-5" icon={<Download aria-hidden className="size-5" />} onClick={() => { setInstall("standalone"); toast("CampusOS terpasang (demo).", "success"); }}>
            Pasang sekarang
          </Button>
        )}
      </section>

      {install === "unsupported" && (
        <Card className="p-5">
          <h2 className="mb-1 text-h3 font-bold">Tetap bisa dipakai dari browser</h2>
          <p className="text-label text-muted">Simpan alamat CampusOS sebagai bookmark, atau buka di Chrome, Edge atau Safari terbaru untuk memasangnya.</p>
        </Card>
      )}

      {install !== "standalone" && (
        <section aria-labelledby="petunjuk">
          <h2 id="petunjuk" className="mb-3 text-h2 font-bold">Petunjuk per perangkat</h2>
          <Card className="px-4 pb-4 md:px-5">
            <Tabs label="Pilih perangkat" value={platform} onChange={setPlatform} tabs={[{ value: "android", label: "Android / Chrome" }, { value: "ios", label: "iPhone / Safari" }, { value: "desktop", label: "Desktop Chrome / Edge" }]}>
              <ol className="flex flex-col gap-3">
                {steps[platform].map((t, i) => (
                  <li key={t} className="flex gap-3 text-body">
                    <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-green-soft text-label font-bold text-primary tabular">{i + 1}</span>
                    <span className="pt-0.5">{t}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-caption text-muted">Nama menu bisa sedikit berbeda tergantung bahasa dan versi browser.</p>
            </Tabs>
          </Card>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-2 flex items-center gap-2 text-h3 font-bold"><WifiOff aria-hidden className="size-5 text-primary" />Offline</h2>
          <ul className="flex flex-col gap-1.5 text-label">
            <li className="flex gap-2"><CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />Kerangka aplikasi dan data contoh terakhir tetap tampil.</li>
            <li className="flex gap-2"><XCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />Absensi, kirim tugas dan kirim pesan dinonaktifkan sampai koneksi kembali.</li>
            <li className="flex gap-2"><Info aria-hidden className="mt-0.5 size-4 shrink-0 text-info" />Tidak ada tindakan yang diantrekan otomatis.</li>
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="mb-2 flex items-center gap-2 text-h3 font-bold"><RefreshCw aria-hidden className="size-5 text-primary" />Pembaruan</h2>
          <p className="mb-4 text-label text-muted">Jika ada versi baru, banner muncul di atas. Muat ulang saat tidak sedang mengisi formulir.</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" loading={checking} disabled={!online} disabledReason="Perlu koneksi internet" onClick={check}>Periksa pembaruan</Button>
            <DemoTag>Simulasi</DemoTag>
          </div>
        </Card>
      </div>

      <section aria-labelledby="faq-pasang">
        <h2 id="faq-pasang" className="mb-2 flex items-center gap-2 text-h2 font-bold"><MonitorSmartphone aria-hidden className="size-6 text-primary" />Pertanyaan</h2>
        <div className="rounded-lg border border-line bg-surface px-4 md:px-5">
          <Accordion title="Apakah perlu mengunduh dari Play Store atau App Store?"><p className="text-body text-muted">Tidak. CampusOS adalah aplikasi web yang dipasang langsung dari browser.</p></Accordion>
          <Accordion title="Bagaimana cara menghapusnya?"><p className="text-body text-muted">Hapus seperti aplikasi lain: tekan lama ikonnya lalu pilih hapus, atau buka pengaturan aplikasi di desktop.</p></Accordion>
          <Accordion title="Kenapa tombol Pasang sekarang tidak muncul?"><p className="text-body text-muted">Tombol hanya muncul jika browser menawarkan pemasangan. Di iPhone, gunakan menu Bagikan di Safari.</p></Accordion>
          <Accordion title="Apakah notifikasi push aktif setelah dipasang?"><p className="text-body text-muted">Belum. Notifikasi push hanya akan diminta setelah ada integrasi nyata dan persetujuan Anda.</p></Accordion>
        </div>
      </section>

      <p className="flex items-center gap-2 text-caption text-muted">
        <Badge tone={s.tone}>{s.title}</Badge> Status pemasangan dibaca dari browser atau dari panel demo.
      </p>
    </div>
  );
}
