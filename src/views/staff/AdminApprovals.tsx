import { useState } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/forms";
import { Async, Empty, formatDateTime } from "../../components/staff/StaffUi";

interface Request { id: string; requestedRole: "assistant" | "lecturer"; reason: string; status: string; createdAt: string; requester: { id: string; name: string; email: string } }

function Item({ r, onDone }: { r: Request; onDone: () => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const decide = async (decision: "approve" | "reject") => {
    setBusy(true); setError("");
    try { await api(`/api/v1/admin/role-requests/${r.id}/decision`, { method: "POST", body: { decision, ...(note.trim() ? { note: note.trim() } : {}) } }); onDone(); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{r.requester.name} <span className="font-normal text-muted">· {r.requester.email}</span></h3><Badge tone="warning">{r.requestedRole === "lecturer" ? "Dosen" : "Asisten lab"}</Badge></div>
      <p className="mt-1 whitespace-pre-line text-label">{r.reason}</p>
      <p className="mt-1 text-caption text-muted">Diajukan {formatDateTime(r.createdAt)}</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1"><Field id={`rn-${r.id}`} label="Catatan untuk pemohon" optional>{(a) => <TextInput id={a.id} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />}</Field></div>
        <Button disabled={busy} onClick={() => decide("approve")}>Setujui</Button>
        <Button variant="secondary" disabled={busy} onClick={() => decide("reject")}>Tolak</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-caption font-semibold text-danger">{error}</p>}
    </li>
  );
}

export default function AdminApprovals() {
  useDocumentTitle("Persetujuan peran");
  const { data, loading, error, reload } = useApi<Request[]>("/api/v1/admin/role-requests?status=pending&limit=100");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Persetujuan peran" description="Permintaan peran asisten lab atau dosen dari mahasiswa. Keputusan dicatat di log audit dan pemohon diberi tahu lewat email." />
      <Async loading={loading} error={error} onRetry={reload}>
        {error === null && data && data.length === 0 ? <Empty>Tidak ada permintaan yang menunggu.</Empty> : <ul className="flex flex-col gap-3">{data?.map((r) => <Item key={r.id} r={r} onDone={reload} />)}</ul>}
      </Async>
      {error?.status === 503 && <Alert tone="info" title="Belum dibuka">Permintaan peran belum diaktifkan di lingkungan ini.</Alert>}
    </div>
  );
}
