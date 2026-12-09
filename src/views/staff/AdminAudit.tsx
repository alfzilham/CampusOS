import { useState } from "react";
import { useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { PageHeader, Pagination } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/forms";
import { Async, Empty, formatDateTime } from "../../components/staff/StaffUi";

interface Entry { id: string; action: string; actorName: string | null; actorRole: string | null; targetType: string | null; targetId: string | null; metadata: Record<string, unknown>; createdAt: string }

export default function AdminAudit() {
  useDocumentTitle("Log audit");
  const [action, setAction] = useState("");
  const [applied, setApplied] = useState("");
  const [from, setFrom] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), limit: "25" });
  if (applied) params.set("action", applied);
  if (appliedFrom) params.set("from", new Date(appliedFrom).toISOString());
  const { data, pagination, loading, error, reload } = useApi<Entry[]>(`/api/v1/admin/audit-logs?${params}`);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Log audit" description="Catatan tindakan istimewa. Data pribadi dan kredensial tidak pernah disimpan di sini." />
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(action.trim()); setAppliedFrom(from); }} className="flex flex-wrap items-end gap-3">
        <div className="min-w-56"><Field id="aud-action" label="Tindakan diawali" hint="Contoh: user., role_request., attendance.">{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} value={action} onChange={(e) => setAction(e.target.value)} />}</Field></div>
        <div className="min-w-56"><Field id="aud-from" label="Sejak">{(a) => <TextInput id={a.id} type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />}</Field></div>
        <Button type="submit" variant="secondary">Terapkan</Button>
      </form>
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Tidak ada catatan.</Empty> : (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-left text-label">
              <caption className="sr-only">Log audit</caption>
              <thead className="bg-subtle text-caption text-muted"><tr><th scope="col" className="p-3">Waktu</th><th scope="col" className="p-3">Pelaku</th><th scope="col" className="p-3">Tindakan</th><th scope="col" className="p-3">Target</th><th scope="col" className="p-3">Rincian</th></tr></thead>
              <tbody>
                {data?.map((e) => (
                  <tr key={e.id} className="border-t border-line align-top">
                    <td className="p-3 whitespace-nowrap text-muted">{formatDateTime(e.createdAt)}</td>
                    <td className="p-3">{e.actorName ?? "Sistem"}{e.actorRole ? <span className="text-caption text-muted"> ({e.actorRole})</span> : null}</td>
                    <td className="p-3 font-mono text-caption">{e.action}</td>
                    <td className="p-3 text-caption text-muted">{e.targetType ?? "—"}{e.targetId ? ` · ${e.targetId.slice(0, 8)}` : ""}</td>
                    <td className="p-3 text-caption text-muted">{Object.keys(e.metadata).length ? JSON.stringify(e.metadata) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
      {pagination && pagination.totalPages > 1 && <Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} />}
    </div>
  );
}
