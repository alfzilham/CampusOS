import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../../lib/staff-api";
import { QrCode } from "../../../components/staff/QrCode";
import { Alert, Badge } from "../../../components/ui/display";
import { Button } from "../../../components/ui/Button";
import { Field, TextInput } from "../../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../../components/staff/StaffUi";

interface SessionSummary { id: string; meetingNumber: number; opensAt: string; closesAt: string; closedAt: string | null; enrolled: number; present: number }
type Status = "present" | "permitted" | "sick" | "absent";
interface Entry { student: { id: string; name: string; npm: string | null }; status: Status | null; method: "qr" | "manual" | null; markedAt: string | null }
interface Detail { session: { id: string; meetingNumber: number; opensAt: string; closesAt: string; closedAt: string | null }; entries: Entry[] }

const STATUS_LABEL: Record<Status, string> = { present: "Hadir", permitted: "Izin", sick: "Sakit", absent: "Alpa" };
const isOpen = (s: { closedAt: string | null; closesAt: string }) => !s.closedAt && new Date(s.closesAt) > new Date();

function LiveQr({ sessionId }: { sessionId: string }) {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const load = () => api<{ token: string }>(`/api/v1/lecturer/attendance-sessions/${sessionId}/qr`)
      .then(({ data }) => { if (live) { setToken(data.token); setError(""); } })
      .catch((e: ApiError) => { if (live) setError(e.message); });
    void load();
    const timer = setInterval(load, 15000);
    return () => { live = false; clearInterval(timer); };
  }, [sessionId]);
  if (error) return <Alert tone="warning" title="Kode QR tidak tersedia">{error}</Alert>;
  return (
    <div className="flex flex-col items-center gap-2">
      {token ? <QrCode value={`${window.location.origin}/app/absensi#t=${encodeURIComponent(token)}`} label="Kode QR absensi, berganti setiap 30 detik" /> : <p role="status" className="text-muted">Membuat kode…</p>}
      <p className="text-caption text-muted">Kode berganti otomatis setiap 30 detik. Tampilkan di layar kelas.</p>
    </div>
  );
}

function SessionPanel({ sessionId, onChanged }: { sessionId: string; onChanged: () => void }) {
  const { data, loading, error, reload } = useApi<Detail>(`/api/v1/lecturer/attendance-sessions/${sessionId}`);
  const [message, setMessage] = useState("");
  const open = data ? isOpen(data.session) : false;

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(reload, 10000);
    return () => clearInterval(timer);
  }, [open, reload]);

  const mark = async (studentId: string, status: Status) => {
    setMessage("");
    try { await api(`/api/v1/lecturer/attendance-sessions/${sessionId}/records/${studentId}`, { method: "PUT", body: { status } }); reload(); onChanged(); } catch (e) { setMessage((e as ApiError).message); }
  };
  const close = async () => {
    try { await api(`/api/v1/lecturer/attendance-sessions/${sessionId}/close`, { method: "POST" }); reload(); onChanged(); } catch (e) { setMessage((e as ApiError).message); }
  };

  return (
    <Async loading={loading && !data} error={error} onRetry={reload}>
      {data && (
        <div className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-h3 font-bold">Pertemuan {data.session.meetingNumber} {open ? <Badge tone="success">Dibuka</Badge> : <Badge tone="neutral">Ditutup</Badge>}</h3>
            {open && <Button variant="secondary" onClick={close}>Tutup sesi</Button>}
          </div>
          {open && <LiveQr sessionId={sessionId} />}
          {message && <Alert tone="error" title="Gagal">{message}</Alert>}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-label">
              <caption className="sr-only">Kehadiran peserta pertemuan {data.session.meetingNumber}</caption>
              <thead className="text-caption text-muted"><tr><th scope="col" className="p-2">Nama</th><th scope="col" className="p-2">NPM</th><th scope="col" className="p-2">Status</th><th scope="col" className="p-2">Waktu</th></tr></thead>
              <tbody>
                {data.entries.map((e) => (
                  <tr key={e.student.id} className="border-t border-line">
                    <td className="p-2 font-semibold">{e.student.name}</td>
                    <td className="p-2 tabular">{e.student.npm ?? "—"}</td>
                    <td className="p-2">
                      <select aria-label={`Status ${e.student.name}`} value={e.status ?? ""} onChange={(ev) => ev.target.value && mark(e.student.id, ev.target.value as Status)} className="h-10 rounded-md border border-control bg-surface px-2">
                        <option value="" disabled>Belum absen</option>
                        {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td className="p-2 text-caption text-muted">{e.markedAt ? `${formatDateTime(e.markedAt)}${e.method === "manual" ? " · manual" : ""}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.entries.length === 0 && <Empty>Belum ada peserta.</Empty>}
          </div>
        </div>
      )}
    </Async>
  );
}

/** Attendance for one class. Shared by lecturers and assigned assistants. */
export function AttendanceTab({ offeringId }: { offeringId: string }) {
  const { data, loading, error, reload } = useApi<SessionSummary[]>(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`);
  const [selected, setSelected] = useState<string | null>(null);
  const [meeting, setMeeting] = useState("");
  const [duration, setDuration] = useState("30");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const nextMeeting = (data?.reduce((max, s) => Math.max(max, s.meetingNumber), 0) ?? 0) + 1;

  const open = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    const number = meeting.trim() === "" ? nextMeeting : Number(meeting);
    const minutes = Number(duration);
    if (!Number.isInteger(number) || number < 1 || number > 40) { setFormError("Nomor pertemuan 1 sampai 40."); return; }
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 240) { setFormError("Durasi 5 sampai 240 menit."); return; }
    setBusy(true);
    try {
      const { data: created } = await api<{ id: string }>(`/api/v1/lecturer/offerings/${offeringId}/attendance-sessions`, { method: "POST", body: { meetingNumber: number, durationMinutes: minutes } });
      setMeeting(""); reload(); setSelected(created.id);
    } catch (e) { setFormError((e as ApiError).message); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col gap-8">
      <Section title="Buka sesi absensi" description="Mahasiswa memindai kode QR yang berganti setiap 30 detik.">
        <form noValidate onSubmit={open} className="flex flex-wrap items-end gap-3">
          <div className="w-40"><Field id="att-meeting" label="Pertemuan ke" hint={`Berikutnya: ${nextMeeting}`}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} inputMode="numeric" value={meeting} onChange={(e) => setMeeting(e.target.value)} />}</Field></div>
          <div className="w-40"><Field id="att-duration" label="Durasi (menit)" error={formError}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} />}</Field></div>
          <Button type="submit" disabled={busy}>{busy ? "Membuka…" : "Buka sesi"}</Button>
        </form>
      </Section>
      <Section title="Sesi">
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada sesi absensi.</Empty> : (
            <ul className="flex flex-col gap-2">
              {data?.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => setSelected(selected === s.id ? null : s.id)} aria-expanded={selected === s.id} className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-left hover:bg-subtle">
                    <span className="font-semibold">Pertemuan {s.meetingNumber}</span>
                    <span className="text-caption text-muted">{formatDateTime(s.opensAt)}</span>
                    <span className="flex items-center gap-2 text-label"><span className="tabular">{s.present}/{s.enrolled} hadir</span>{isOpen(s) ? <Badge tone="success">Dibuka</Badge> : <Badge tone="neutral">Ditutup</Badge>}</span>
                  </button>
                  {selected === s.id && <div className="mt-2"><SessionPanel sessionId={s.id} onChanged={reload} /></div>}
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Section>
    </div>
  );
}
