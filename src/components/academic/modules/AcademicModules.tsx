// Real MyAcademic modules on the academic API. Each renders inside the module page.
import { useState } from "react";
import { Link } from "@/lib/router";
import { CalendarRange, ClipboardList, FileText, IdCard, Wallet } from "lucide-react";
import { api, ApiError, useApi } from "../../../lib/staff-api";
import { useAppState } from "../../../lib/app-state";
import { Alert, Badge, EmptyState, ErrorState, SkeletonList } from "../../ui/display";
import { Button, ButtonLink } from "../../ui/Button";
import { Dialog } from "../../ui/overlay";
import { DAYS, hhmm } from "../../staff/StaffUi";

const date = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { dateStyle: "medium" });
const idr = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const profileHint = (e: { status: number } | null) => e?.status === 403 ? "Modul ini untuk mahasiswa. Lengkapi profil mahasiswa (NPM) di halaman onboarding jika Anda mahasiswa." : undefined;

function Loadable<T>({ state, children, label }: { state: { data: T | undefined; loading: boolean; error: ApiError | null; reload: () => void }; label: string; children: (data: T) => React.ReactNode }) {
  if (state.loading && state.data === undefined) return <SkeletonList rows={3} label={`Memuat ${label}`} />;
  if (state.error) return <ErrorState title={`${label[0].toUpperCase()}${label.slice(1)} belum dapat dimuat`} onRetry={state.reload}>{profileHint(state.error) ?? state.error.message}</ErrorState>;
  return state.data === undefined ? null : <>{children(state.data)}</>;
}

interface Meeting { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }
interface Enrollment { id: string; status: "enrolled" | "dropped"; offering: { id: string; code: string; title: string; section: string; sks: number; lecturerName: string | null; meetings: Meeting[] } }
interface Krs { semesterId: string | null; totalSks: number; maxSks: number; enrollments: Enrollment[] }

export function KrsModule() {
  const state = useApi<Krs>("/api/v1/academic/enrollments");
  const { toast } = useAppState();
  const [drop, setDrop] = useState<Enrollment | null>(null);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    if (!drop) return;
    setBusy(true);
    try { await api(`/api/v1/academic/enrollments/${drop.id}`, { method: "DELETE" }); toast("Kelas dihapus dari KRS.", "success"); state.reload(); } catch (e) { toast((e as ApiError).message, "error"); } finally { setBusy(false); setDrop(null); }
  };
  return (
    <Loadable state={state} label="KRS">
      {(krs) => (
        <div className="flex flex-col gap-4">
          <p className="text-label tabular">SKS terambil <strong>{krs.totalSks}</strong> dari maksimal {krs.maxSks}.</p>
          {krs.enrollments.length === 0 ? (
            <EmptyState icon={<ClipboardList />} title="KRS masih kosong" action={<ButtonLink to="/app/jelajah">Cari kelas</ButtonLink>}>Tambahkan kelas dari Jelajah atau dengan kode kelas dari dosen.</EmptyState>
          ) : (
            <ul className="flex flex-col gap-2" aria-label="Kelas di KRS">
              {krs.enrollments.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start gap-3 rounded-lg border border-line bg-surface p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold [overflow-wrap:anywhere]">{e.offering.code} · {e.offering.title} ({e.offering.section})</p>
                    <p className="text-caption text-muted">{e.offering.sks} SKS · {e.offering.lecturerName ?? "Dosen belum ditentukan"}</p>
                    <p className="text-caption text-muted tabular">{e.offering.meetings.map((m) => `${DAYS[m.weekday]} ${hhmm(m.startMinute)}–${hhmm(m.endMinute)}`).join(" · ")}</p>
                  </div>
                  <Button variant="tertiary" size="sm" onClick={() => setDrop(e)}>Hapus<span className="sr-only"> {e.offering.title}</span></Button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-caption text-muted">Perubahan KRS hanya bisa dilakukan selama masa pengisian KRS. <Link to="/app/jelajah" className="font-semibold text-primary underline">Tambah kelas</Link></p>
          <Dialog open={!!drop} onClose={() => setDrop(null)} busy={busy} title="Hapus kelas dari KRS?" description={drop ? `${drop.offering.code} · ${drop.offering.title}` : undefined}
            footer={<><Button variant="secondary" onClick={() => setDrop(null)}>Batal</Button><Button onClick={() => void confirm()} disabled={busy}>Hapus</Button></>}>
            <p>Anda tidak lagi tercatat di kelas ini, termasuk grup obrolan dan tugasnya.</p>
          </Dialog>
        </div>
      )}
    </Loadable>
  );
}

interface Khs { ipk: number | null; totalSks: number; semesters: { semesterId: string; semesterLabel: string; sks: number; ips: number | null; items: { enrollmentId: string; code: string; title: string; sks: number; letter: string | null }[] }[] }

export function KhsModule() {
  const state = useApi<Khs>("/api/v1/academic/grades");
  return (
    <Loadable state={state} label="KHS">
      {(khs) => khs.semesters.length === 0 ? <EmptyState icon={<FileText />} title="Belum ada nilai">Nilai muncul setelah dosen atau admin menerbitkannya.</EmptyState> : (
        <div className="flex flex-col gap-6">
          <p className="text-label tabular">IPK <strong>{khs.ipk?.toFixed(2) ?? "–"}</strong> dari {khs.totalSks} SKS.</p>
          {khs.semesters.map((s) => (
            <section key={s.semesterId} aria-labelledby={`khs-${s.semesterId}`}>
              <h2 id={`khs-${s.semesterId}`} className="mb-2 text-h3 font-bold">{s.semesterLabel} <span className="font-normal text-muted tabular">· IPS {s.ips?.toFixed(2) ?? "–"} · {s.sks} SKS</span></h2>
              <table className="w-full text-left text-label">
                <caption className="sr-only">Nilai {s.semesterLabel}</caption>
                <thead><tr className="border-b border-line text-muted"><th scope="col" className="py-2 pr-3">Kode</th><th scope="col" className="py-2 pr-3">Mata kuliah</th><th scope="col" className="py-2 pr-3">SKS</th><th scope="col" className="py-2">Nilai</th></tr></thead>
                <tbody>{s.items.map((i) => <tr key={i.enrollmentId} className="border-b border-line"><td className="py-2 pr-3 tabular">{i.code}</td><td className="py-2 pr-3">{i.title}</td><td className="py-2 pr-3 tabular">{i.sks}</td><td className="py-2 font-semibold">{i.letter ?? "–"}</td></tr>)}</tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </Loadable>
  );
}

interface Card { name: string; npm: string; studyProgram: string; cohort: number; status: "active" | "inactive"; semesterLabel: string | null; validUntil: string | null }

export function CardModule() {
  const state = useApi<Card>("/api/v1/me/student-card");
  return (
    <Loadable state={state} label="kartu mahasiswa">
      {(c) => (
        <div className="max-w-md rounded-xl bg-forest p-6 text-white">
          <div className="flex items-center justify-between"><IdCard aria-hidden className="size-8" /><Badge tone={c.status === "active" ? "success" : "warning"}>{c.status === "active" ? "Aktif" : "Tidak aktif"}</Badge></div>
          <p className="mt-6 text-h2 font-bold [overflow-wrap:anywhere]">{c.name}</p>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-label">
            <div><dt className="opacity-80">NPM</dt><dd className="font-semibold tabular">{c.npm}</dd></div>
            <div><dt className="opacity-80">Angkatan</dt><dd className="font-semibold tabular">{c.cohort}</dd></div>
            <div className="col-span-2"><dt className="opacity-80">Program studi</dt><dd className="font-semibold">{c.studyProgram}</dd></div>
            <div className="col-span-2"><dt className="opacity-80">Berlaku</dt><dd className="font-semibold">{c.validUntil ? `sampai ${date(c.validUntil)}` : "Tidak ada semester aktif"}{c.semesterLabel ? ` (${c.semesterLabel})` : ""}</dd></div>
          </dl>
          <p className="mt-4 text-caption opacity-80">Kartu digital CampusOS, bukan pengganti kartu resmi kampus.</p>
        </div>
      )}
    </Loadable>
  );
}

interface Finance { outstandingIdr: number; records: { id: string; description: string; amountIdr: number; status: "billed" | "paid" | "overdue" | "waived"; dueOn: string | null; paidOn: string | null; reference: string | null }[] }
const FIN = { billed: { label: "Belum dibayar", tone: "warning" }, paid: { label: "Lunas", tone: "success" }, overdue: { label: "Lewat tenggat", tone: "danger" }, waived: { label: "Dibebaskan", tone: "info" } } as const;

export function FinanceModule() {
  const state = useApi<Finance>("/api/v1/me/finance");
  return (
    <Loadable state={state} label="keuangan">
      {(f) => (
        <div className="flex flex-col gap-4">
          <p className="text-label">Sisa tagihan <strong className="tabular">{idr(f.outstandingIdr)}</strong></p>
          {f.records.length === 0 ? <EmptyState icon={<Wallet />} title="Belum ada tagihan">Tagihan muncul setelah dimuat oleh bagian keuangan.</EmptyState> : (
            <ul className="flex flex-col gap-2" aria-label="Tagihan">
              {f.records.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4">
                  <div className="min-w-0 flex-1"><p className="font-semibold">{r.description}</p><p className="text-caption text-muted">{r.dueOn ? `Tenggat ${date(r.dueOn)}` : ""}{r.paidOn ? ` · Dibayar ${date(r.paidOn)}` : ""}{r.reference ? ` · Ref ${r.reference}` : ""}</p></div>
                  <span className="font-semibold tabular">{idr(r.amountIdr)}</span>
                  <Badge tone={FIN[r.status].tone}>{FIN[r.status].label}</Badge>
                </li>
              ))}
            </ul>
          )}
          <Alert tone="info" title="Hanya informasi">Pembayaran dilakukan melalui kanal resmi kampus. CampusOS tidak memproses pembayaran.</Alert>
        </div>
      )}
    </Loadable>
  );
}

interface CalendarEvent { id: string; title: string; kind: "academic" | "holiday" | "exam" | "krs" | "other"; startsOn: string; endsOn: string | null }
const KIND = { academic: "Akademik", holiday: "Libur", exam: "Ujian", krs: "KRS", other: "Lainnya" } as const;

export function CalendarModule() {
  const state = useApi<CalendarEvent[]>("/api/v1/academic/calendar");
  return (
    <Loadable state={state} label="kalender akademik">
      {(events) => events.length === 0 ? <EmptyState icon={<CalendarRange />} title="Belum ada agenda">Tanggal penting semester muncul setelah admin menambahkannya.</EmptyState> : (
        <ul className="flex flex-col gap-2" aria-label="Agenda akademik">
          {events.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface p-4">
              <span className="min-w-36 text-label font-semibold tabular">{date(e.startsOn)}{e.endsOn && e.endsOn !== e.startsOn ? ` – ${date(e.endsOn)}` : ""}</span>
              <span className="min-w-0 flex-1">{e.title}</span>
              <Badge>{KIND[e.kind]}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Loadable>
  );
}
