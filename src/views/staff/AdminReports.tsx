import { useState } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader, Pagination } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/forms";
import { Async, Empty, formatDateTime } from "../../components/staff/StaffUi";

interface Report { id: string; targetType: string; targetId: string; reason: string; details: string | null; status: "open" | "resolved" | "dismissed"; createdAt: string; resolutionNote: string | null; reporter: { id: string; name: string }; targetLabel: string | null }
const REASON: Record<string, string> = { spam: "Spam", abuse: "Pelecehan", inappropriate: "Tidak pantas", misinformation: "Informasi menyesatkan", other: "Lainnya" };

function Item({ r, onDone }: { r: Report; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const act = async (action: "dismiss" | "resolve" | "takedown") => {
    setBusy(true); setError("");
    try { await api(`/api/v1/admin/reports/${r.id}/resolve`, { method: "POST", body: { action, ...(note.trim() ? { note: note.trim() } : {}) } }); onDone(); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{r.targetLabel ?? r.targetId} <span className="font-normal text-muted">({r.targetType})</span></h3>
        <Badge tone={r.status === "open" ? "warning" : "neutral"}>{r.status === "open" ? "Terbuka" : r.status === "resolved" ? "Selesai" : "Ditolak"}</Badge>
      </div>
      <p className="mt-1 text-label">{REASON[r.reason] ?? r.reason}{r.details ? ` — ${r.details}` : ""}</p>
      <p className="text-caption text-muted">Dilaporkan {r.reporter.name} · {formatDateTime(r.createdAt)}</p>
      {r.status !== "open" && r.resolutionNote && <p className="mt-1 text-label text-muted">Catatan: {r.resolutionNote}</p>}
      {r.status === "open" && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1"><Field id={`rn-${r.id}`} label="Catatan" optional>{(a) => <TextInput id={a.id} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field></div>
          {r.targetType === "news" && <Button disabled={busy} onClick={() => act("takedown")}>Turunkan berita</Button>}
          {r.targetType === "message" && <Button disabled={busy} onClick={() => act("takedown")}>Sembunyikan pesan</Button>}
          {r.targetType === "media" && <Button disabled={busy} onClick={() => act("takedown")}>Hapus berkas</Button>}
          <Button variant="secondary" disabled={busy} onClick={() => act("resolve")}>Tandai selesai</Button>
          <Button variant="tertiary" disabled={busy} onClick={() => act("dismiss")}>Tolak laporan</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-caption font-semibold text-danger">{error}</p>}
    </li>
  );
}

export default function AdminReports() {
  useDocumentTitle("Laporan");
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const { data, pagination, loading, error, reload } = useApi<Report[]>(`/api/v1/admin/reports?page=${page}&limit=20${status ? `&status=${status}` : ""}`);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Laporan konten" description="Antrian moderasi. Setiap keputusan dicatat di log audit." />
      <label className="flex max-w-48 flex-col gap-1.5 text-label font-semibold">Status
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal"><option value="open">Terbuka</option><option value="resolved">Selesai</option><option value="dismissed">Ditolak</option><option value="">Semua</option></select>
      </label>
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Tidak ada laporan.</Empty> : <ul className="flex flex-col gap-3">{data?.map((r) => <Item key={r.id + r.status} r={r} onDone={reload} />)}</ul>}
      </Async>
      {pagination && pagination.totalPages > 1 && <Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} />}
      {error?.status === 403 && <Alert tone="info" title="Hanya admin">Antrian moderasi khusus admin.</Alert>}
    </div>
  );
}
