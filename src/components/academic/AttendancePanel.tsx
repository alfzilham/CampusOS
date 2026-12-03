// Attendance status panel for A02 (student) and L01 (assistant), WORKFLOW §4. Purely simulated: nothing is sent,
// nothing is queued, and the result is always labelled demo.
import { useState } from "react";
import { Link } from "@/lib/router";
import { CalendarX2, CheckCircle2, CircleAlert, Clock, Fingerprint, Info, RefreshCw, TimerOff, WifiOff, type LucideIcon } from "lucide-react";
import { Alert, Badge, Card, EmptyState, ErrorState, Skeleton, SyncNote } from "../ui/display";
import { Button } from "../ui/Button";
import { Segmented } from "../ui/forms";
import { Dialog } from "../ui/overlay";
import { useDemo, useMockAction, useViewState } from "../../lib/demo";
import { DEMO_NOW, longDate, sameDay, time } from "../../lib/format";
import { attendanceWindows, courseById, events, type AttendanceState } from "../../lib/fixtures";

type Sim = "ok" | "fail" | "expired";

const look: Record<Exclude<AttendanceState, "submitting">, { icon: LucideIcon; title: string; tone: string }> = {
  "not-yet": { icon: Clock, title: "Belum masuk waktu absen", tone: "text-white" },
  eligible: { icon: Fingerprint, title: "Absen sudah dibuka", tone: "text-yellow" },
  recorded: { icon: CheckCircle2, title: "Tercatat (demo)", tone: "text-yellow" },
  rejected: { icon: CircleAlert, title: "Absen belum tercatat", tone: "text-white" },
  expired: { icon: TimerOff, title: "Waktu absen sudah berakhir", tone: "text-white" },
  offline: { icon: WifiOff, title: "Perlu koneksi internet", tone: "text-white" },
};

export function AttendancePanel({ context }: { context: "student" | "assistant" }) {
  const view = useViewState();
  const { online, toast, markSynced, demoMode } = useDemo();
  const mock = useMockAction();
  const [result, setResult] = useState<null | "recorded" | "rejected" | "expired">(null);
  const [recordedAt, setRecordedAt] = useState<Date | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshedStale, setRefreshedStale] = useState(false);
  const [sim, setSim] = useState<Sim>("ok");

  const win = view === "empty" ? undefined : attendanceWindows.find((w) => w.context === context);
  const course = win && courseById(win.courseId);
  const ev = win && events.find((e) => e.id === win.eventId);
  const clockState = (): AttendanceState => (!win ? "not-yet" : DEMO_NOW < win.openAt ? "not-yet" : DEMO_NOW > win.closeAt ? "expired" : "eligible");
  const stale = view === "stale" && !refreshedStale;
  const state: AttendanceState = result === "recorded" ? "recorded" : !online ? "offline" : result ?? clockState();

  const refresh = () => {
    setRefreshing(true);
    mock(null)
      .then(() => {
        markSynced();
        setResult((r) => (r === "recorded" ? r : null));
        setRefreshedStale(true);
        toast(clockState() === "eligible" ? "Status diperbarui (demo). Absen sudah dibuka." : "Status diperbarui (demo). Absen belum dibuka.", "success");
      })
      .catch(() => toast("Status belum dapat diperbarui. Periksa koneksi.", "error"))
      .finally(() => setRefreshing(false));
  };

  const submit = () => {
    // Re-check at confirm time: the window or the connection may have changed since the dialog opened.
    if (!online || clockState() !== "eligible") { setConfirm(false); toast("Absen tidak dapat dikirim saat ini.", "error"); return; }
    setSubmitting(true);
    mock(null, { fail: sim !== "ok" })
      .then(() => { setResult("recorded"); setRecordedAt(DEMO_NOW); toast("Absensi tercatat (demo)", "success"); })
      .catch((e: Error) => { if (e.message !== "offline") setResult(sim === "expired" ? "expired" : "rejected"); toast("Absensi belum tercatat (demo)", "error"); })
      .finally(() => { setSubmitting(false); setConfirm(false); });
  };

  if (!demoMode) return (
    <div className="max-w-[760px]">
      <Alert tone="info" title="API presensi belum tersedia">
        Status dan aksi absensi di halaman ini hanya simulasi mode demo. Belum ada riwayat atau aksi presensi yang tersedia untuk akun server.
      </Alert>
    </div>
  );

  if (view === "loading")
    return (
      <div aria-busy="true" className="max-w-[760px]"><span className="sr-only">Memuat status absensi…</span><Skeleton className="h-64 rounded-xl" /><Skeleton className="mt-4 h-24 rounded-lg" /></div>
    );
  if (view === "error") return <ErrorState title="Status absensi belum dapat dimuat" onRetry={refresh} />;

  const windowText = win && `${time(win.openAt)}–${time(win.closeAt)} WIB`;
  const L = look[state === "submitting" ? "eligible" : state];
  const message: Record<AttendanceState, string> = {
    "not-yet": `Absen dibuka pukul ${win ? time(win.openAt) : "-"} WIB. Jika jadwal sudah dimulai tetapi tombol belum muncul, perbarui status.`,
    eligible: `Absen terbuka sampai pukul ${win ? time(win.closeAt) : "-"} WIB.`,
    submitting: "Mengirim absen (demo)…",
    recorded: `Tercatat pukul ${recordedAt ? time(recordedAt) : time(DEMO_NOW)} WIB. Ini hasil simulasi, bukan presensi resmi.`,
    rejected: "Permintaan ditolak (simulasi). Perbarui status, lalu coba lagi bila absen masih terbuka.",
    expired: "Batas waktu absen terlewati (simulasi). Perbarui status untuk melihat keadaan terbaru.",
    offline: "Hubungkan kembali ke internet. Absen tidak disimpan untuk dikirim nanti.",
  };

  const others = context === "student" && view !== "empty"
    ? events.filter((e) => e.kind !== "tugas" && e.id !== win?.eventId && sameDay(e.startsAt, DEMO_NOW))
    : [];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,760px)_300px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Alert tone="info" title="Absensi di prototipe tidak tercatat di sistem kampus.">
          Untuk presensi resmi, gunakan sistem kampus.
        </Alert>
        {stale && <SyncNote stale onRefresh={refresh} refreshing={refreshing} />}

        {!win ? (
          <Card><EmptyState icon={<CalendarX2 />} title="Tidak ada jadwal absensi hari ini">Data contoh tidak memuat sesi yang perlu diabsen pada {longDate(DEMO_NOW)}.</EmptyState></Card>
        ) : (
          <section aria-labelledby="absen-status" className="rounded-xl bg-forest p-5 text-white md:p-6">
            <p className="text-label text-on-forest-muted">{context === "student" ? "Mahasiswa" : "Asisten lab"} · {longDate(DEMO_NOW)}</p>
            <div className="mt-4 flex items-start gap-3" aria-live="polite">
              <L.icon aria-hidden className={`mt-1 size-7 shrink-0 ${L.tone}`} />
              <div className="min-w-0">
                <h2 id="absen-status" className="text-h1 font-bold">{L.title}</h2>
                <p className="mt-1 text-body text-on-forest-muted">{message[state]}</p>
              </div>
            </div>
            <dl className="mt-5 grid gap-3 rounded-lg bg-white/10 p-4 text-label sm:grid-cols-2">
              <div className="min-w-0"><dt className="text-on-forest-muted">{context === "student" ? "Kelas" : "Praktikum"}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{ev?.title ?? course?.title} {course && <span className="font-normal">({course.code})</span>}</dd></div>
              <div><dt className="text-on-forest-muted">Waktu absen</dt><dd className="font-semibold tabular">{windowText}</dd></div>
              {ev?.room && <div><dt className="text-on-forest-muted">Ruang</dt><dd className="font-semibold">{ev.room}</dd></div>}
              <div><dt className="text-on-forest-muted">Sumber</dt><dd className="font-semibold">{ev?.source ?? "Data contoh"}</dd></div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              {state === "eligible" && (
                <Button variant="on-forest" size="lg" icon={<Fingerprint aria-hidden className="size-5" />} disabled={stale} onClick={() => setConfirm(true)}>Absen sekarang</Button>
              )}
              {state === "offline" && <Button variant="on-forest" size="lg" disabled>Absen sekarang</Button>}
              {state !== "recorded" && (
                <Button variant="on-forest-outline" size="lg" icon={<RefreshCw aria-hidden className={`size-4 ${refreshing ? "animate-spin" : ""}`} />} loading={refreshing} disabled={!online} onClick={refresh}>
                  Perbarui status
                </Button>
              )}
            </div>
            {stale && state === "eligible" && <p className="mt-2 text-caption text-on-forest-muted">Perbarui status dulu sebelum absen, karena data mungkin sudah usang.</p>}
          </section>
        )}

        {others.length > 0 && (
          <section aria-labelledby="sesi-lain">
            <h2 id="sesi-lain" className="mb-3 text-h2 font-bold">Sesi lain hari ini</h2>
            <ul className="flex flex-col gap-2">
              {others.map((e) => {
                const done = (e.endsAt ?? e.startsAt) < DEMO_NOW, started = e.startsAt <= DEMO_NOW;
                return (
                  <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4">
                    <span className="w-24 shrink-0 text-label font-semibold tabular">{time(e.startsAt)}{e.endsAt && `–${time(e.endsAt)}`}</span>
                    <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{e.title}</span>
                    {done ? <Badge icon={<CheckCircle2 aria-hidden className="size-3.5" />}>Selesai</Badge>
                      : started ? <Badge tone="success" icon={<Fingerprint aria-hidden className="size-3.5" />}>Sedang berlangsung</Badge>
                      : <Badge icon={<Clock aria-hidden className="size-3.5" />}>Belum masuk waktu</Badge>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {view !== "stale" && <SyncNote onRefresh={refresh} refreshing={refreshing} />}
      </div>

      <aside className="flex flex-col gap-4" aria-label="Petunjuk dan kontrol demo">
        <Card className="p-4">
          <h2 className="flex items-center gap-2 text-h3 font-bold"><Info aria-hidden className="size-5 text-primary" />Petunjuk</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-label text-muted">
            <li>Tombol absen hanya muncul saat waktu absen terbuka.</li>
            <li>Jika jadwal sudah dimulai tetapi tombol belum muncul, ketuk Perbarui status.</li>
            <li>Saat offline, absen tidak bisa dikirim dan tidak diantrekan.</li>
          </ul>
          <Link to="/docs/absensi" className="mt-3 inline-flex min-h-11 items-center text-label font-semibold text-primary hover:underline">Baca panduan absensi</Link>
        </Card>
        <Card className="border-dashed p-4">
          <h2 className="text-h3 font-bold">Kontrol demo</h2>
          <p className="mt-1 text-caption text-muted">Pilih hasil yang disimulasikan saat Anda menekan Absen sekarang.</p>
          <div className="mt-3">
            <Segmented<Sim> label="Hasil simulasi" value={sim} onChange={setSim} full options={[{ value: "ok", label: "Berhasil" }, { value: "fail", label: "Gagal" }, { value: "expired", label: "Kedaluwarsa" }]} />
          </div>
          {result && <Button variant="tertiary" size="sm" className="mt-2" onClick={() => { setResult(null); setRecordedAt(null); }}>Ulangi simulasi</Button>}
        </Card>
      </aside>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        busy={submitting}
        size="sm"
        title="Konfirmasi absen"
        description="Pastikan kelas dan waktunya sesuai."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)} disabled={submitting}>Batal</Button>
            <Button onClick={submit} loading={submitting}>{submitting ? "Mengirim…" : "Ya, absen sekarang"}</Button>
          </>
        }
      >
        <dl className="grid gap-2 text-label">
          <div><dt className="text-muted">{context === "student" ? "Kelas" : "Praktikum"}</dt><dd className="font-semibold">{ev?.title} ({course?.code})</dd></div>
          <div><dt className="text-muted">Waktu absen</dt><dd className="font-semibold tabular">{windowText}</dd></div>
          {ev?.room && <div><dt className="text-muted">Ruang</dt><dd className="font-semibold">{ev.room}</dd></div>}
        </dl>
        <p className="mt-4 rounded-md bg-subtle p-3 text-caption text-muted">Simulasi: hasil absen tidak dikirim ke sistem kampus.</p>
      </Dialog>
    </div>
  );
}
