import { useState } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader } from "../../components/ui/display";
import { Async, Empty } from "../../components/staff/StaffUi";
import type { AdminUser } from "./AdminUsers";

interface Project { id: string; title: string; status: string; student: { id: string; name: string }; supervisor: { id: string; name: string } | null }

export default function AdminProjects() {
  useDocumentTitle("Tugas akhir");
  const { data, loading, error, reload } = useApi<Project[]>("/api/v1/admin/final-projects");
  const lecturers = useApi<AdminUser[]>("/api/v1/admin/users?role=lecturer&limit=100");
  const [message, setMessage] = useState("");
  const assign = async (p: Project, supervisorId: string) => {
    if (!supervisorId) return;
    setMessage("");
    try { await api(`/api/v1/admin/final-projects/${p.id}/supervisor`, { method: "PUT", body: { supervisorId } }); reload(); } catch (e) { setMessage((e as ApiError).message); }
  };
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tugas akhir" description="Tetapkan atau ganti dosen pembimbing tugas akhir mahasiswa." />
      {message && <Alert tone="error" title="Gagal">{message}</Alert>}
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Belum ada usulan tugas akhir.</Empty> : (
          <ul className="flex flex-col gap-2">
            {data?.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
                <span className="text-label"><span className="font-semibold">{p.title}</span> <span className="text-muted">· {p.student.name}</span> <Badge tone="neutral">{p.status}</Badge></span>
                <select aria-label={`Pembimbing ${p.title}`} value={p.supervisor?.id ?? ""} onChange={(e) => assign(p, e.target.value)} className="h-10 max-w-56 rounded-md border border-control bg-surface px-2">
                  <option value="">Belum ditetapkan</option>
                  {lecturers.data?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  );
}
