// Student attendance from the shared model: QR check-in (the classroom QR opens /app/absensi#t=<token>) and a summary per class.
import { useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, EmptyState, ErrorState, PageHeader, SkeletonList } from "../ui/display";

export interface AttendanceSummary {
  offering: { id: string; code: string; title: string };
  sessionsHeld: number; present: number; permitted: number; sick: number; absent: number; percentage: number | null;
  records: { sessionId: string; meetingNumber: number; date: string; status: "present" | "permitted" | "sick" | "absent" }[];
}

export const STATUS = { present: { label: "Hadir", tone: "success" }, permitted: { label: "Izin", tone: "info" }, sick: { label: "Sakit", tone: "warning" }, absent: { label: "Alpa", tone: "danger" } } as const;

/** Reads a check-in token from `#t=` (kept out of the query string so it never reaches server logs) and clears it. */
function takeToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = new URLSearchParams(window.location.hash.slice(1)).get("t");
  if (token) window.history.replaceState(null, "", window.location.pathname);
  return token;
}

export function ServerAttendance() {
  useDocumentTitle("Absensi");
  const { data, loading, error, reload } = useApi<AttendanceSummary[]>("/api/v1/academic/attendance");
  const [checkIn, setCheckIn] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = takeToken();
    if (!token) return;
    api<{ offering?: { title?: string } }>("/api/v1/academic/attendance/check-in", { method: "POST", body: { token } })
      .then(() => { setCheckIn({ tone: "success", text: "Kehadiran Anda tercatat." }); reload(); })
      .catch((e: ApiError) => setCheckIn({ tone: "error", text: e.status === 404 ? "Kode tidak berlaku untuk kelas Anda." : e.message }));
  }, [reload]);

  return (
    <div className="mx-auto max-w-[800px]">
      <PageHeader title="Absensi" description="Pindai kode QR yang ditampilkan dosen dengan kamera ponsel untuk mencatat kehadiran. Ringkasan kehadiran per kelas semester ini ada di bawah." />
      {checkIn && <div className="mb-5"><Alert tone={checkIn.tone} title={checkIn.tone === "success" ? "Absen berhasil" : "Absen belum berhasil"} urgent={checkIn.tone === "error"}>{checkIn.text}</Alert></div>}
      {loading && !data ? <SkeletonList rows={3} label="Memuat absensi" /> : error ? <ErrorState title="Absensi belum dapat dimuat" onRetry={reload}>{error.message}</ErrorState> : (data ?? []).length === 0 ? (
        <EmptyState icon={<CalendarCheck />} title="Belum ada data kehadiran">Kehadiran muncul setelah Anda terdaftar di kelas dan dosen membuka sesi absensi.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Kehadiran per kelas">
          {data!.map((s) => (
            <li key={s.offering.id} className="rounded-lg border border-line bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-h3 font-bold [overflow-wrap:anywhere]"><Link to={`/app/kelas/${s.offering.id}/presensi`} className="hover:underline">{s.offering.code} · {s.offering.title}</Link></h2>
                <span className="text-h3 font-bold tabular">{s.percentage === null ? "–" : `${Math.round(s.percentage)}%`}</span>
              </div>
              <p className="mt-1 flex flex-wrap gap-2 text-label">
                <span className="text-muted tabular">{s.sessionsHeld} pertemuan</span>
                {(["present", "permitted", "sick", "absent"] as const).map((k) => <Badge key={k} tone={STATUS[k].tone}>{STATUS[k].label} {s[k]}</Badge>)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 flex gap-2 text-caption text-muted"><CheckCircle2 aria-hidden className="size-4 shrink-0" />Kode QR berganti setiap 30 detik dan hanya berlaku untuk mahasiswa yang terdaftar di kelas tersebut.</p>
    </div>
  );
}

export function ServerClassPresence({ offeringId }: { offeringId: string }) {
  const { data, loading, error, reload } = useApi<AttendanceSummary[]>(`/api/v1/academic/attendance?offeringId=${encodeURIComponent(offeringId)}`);
  const summary = data?.[0];
  if (loading && !data) return <SkeletonList rows={4} label="Memuat presensi" />;
  if (error) return <ErrorState title="Presensi belum dapat dimuat" onRetry={reload}>{error.message}</ErrorState>;
  if (!summary || summary.records.length === 0) return <EmptyState icon={<CalendarCheck />} title="Belum ada pertemuan">Riwayat muncul setelah dosen membuka sesi absensi.</EmptyState>;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-label text-muted tabular">Kehadiran {summary.percentage === null ? "–" : `${Math.round(summary.percentage)}%`} dari {summary.sessionsHeld} pertemuan.</p>
      <table className="w-full text-left text-label">
        <caption className="sr-only">Riwayat presensi per pertemuan</caption>
        <thead><tr className="border-b border-line text-muted"><th scope="col" className="py-2 pr-3">Pertemuan</th><th scope="col" className="py-2 pr-3">Tanggal</th><th scope="col" className="py-2">Status</th></tr></thead>
        <tbody>{summary.records.map((r) => <tr key={r.sessionId} className="border-b border-line"><td className="py-2 pr-3 tabular">{r.meetingNumber}</td><td className="py-2 pr-3">{new Date(r.date).toLocaleDateString("id-ID", { dateStyle: "medium" })}</td><td className="py-2"><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></td></tr>)}</tbody>
      </table>
    </div>
  );
}
