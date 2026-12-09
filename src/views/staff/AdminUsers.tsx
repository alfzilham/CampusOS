import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, Badge, PageHeader, Pagination } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, TextInput } from "../../components/ui/forms";
import { Async, Empty, Section } from "../../components/staff/StaffUi";

export interface AdminUser { id: string; name: string; email: string; role: "student" | "assistant" | "lecturer" | "admin"; emailVerified: boolean; disabled: boolean; createdAt: string; npm: string | null; advisorId: string | null; advisorName: string | null }
const ROLES = [["student", "Mahasiswa"], ["assistant", "Asisten lab"], ["lecturer", "Dosen"]] as const;
const ROLE_LABEL: Record<AdminUser["role"], string> = { student: "Mahasiswa", assistant: "Asisten lab", lecturer: "Dosen", admin: "Admin" };

function InviteForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"student" | "assistant" | "lecturer">("lecturer");
  const [errors, setErrors] = useState<{ name?: string; email?: string; form?: string }>({});
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setDone("");
    const next = { name: name.trim().length >= 2 ? undefined : "Isi nama.", email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? undefined : "Isi email yang valid." };
    setErrors(next);
    if (next.name || next.email) return;
    setBusy(true);
    try { await api("/api/v1/admin/users", { method: "POST", body: { name: name.trim(), email: email.trim(), role } }); setDone(`Akun dibuat. ${email.trim()} menerima email untuk memilih kata sandi.`); setName(""); setEmail(""); onDone(); } catch (e) { setErrors({ form: (e as ApiError).message }); } finally { setBusy(false); }
  };

  return (
    <form noValidate onSubmit={submit} className="grid max-w-3xl gap-4 sm:grid-cols-2">
      <Field id="inv-name" label="Nama lengkap" error={errors.name}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field id="inv-email" label="Email" error={errors.email}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
      <label className="flex flex-col gap-1.5 text-label font-semibold">Peran
        <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal">{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </label>
      <div className="flex items-end"><Button type="submit" disabled={busy}>{busy ? "Membuat…" : "Buat akun"}</Button></div>
      {errors.form && <div className="sm:col-span-2"><Alert tone="error" title="Gagal membuat akun">{errors.form}</Alert></div>}
      {done && <div className="sm:col-span-2"><Alert tone="success" title="Berhasil">{done}</Alert></div>}
    </form>
  );
}

export default function AdminUsers() {
  useDocumentTitle("Pengguna");
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState("");
  const params = new URLSearchParams({ page: String(page), limit: "20" });
  if (applied) params.set("q", applied);
  if (role) params.set("role", role);
  if (status) params.set("status", status);
  const { data, pagination, loading, error, reload } = useApi<AdminUser[]>(`/api/v1/admin/users?${params}`);
  const lecturers = useApi<AdminUser[]>("/api/v1/admin/users?role=lecturer&limit=100");

  const patch = async (user: AdminUser, body: { role?: string; disabled?: boolean }) => {
    setMessage("");
    try { await api(`/api/v1/admin/users/${user.id}`, { method: "PATCH", body }); reload(); } catch (e) { setMessage((e as ApiError).message); }
  };
  const assignAdvisor = async (user: AdminUser, advisorId: string) => {
    if (!advisorId) return;
    setMessage("");
    try { await api(`/api/v1/admin/students/${user.id}/advisor`, { method: "PUT", body: { advisorId } }); reload(); } catch (e) { setMessage((e as ApiError).message); }
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Pengguna" description="Cari akun, ubah peran, nonaktifkan akun, dan tetapkan dosen pembimbing akademik." />
      <form role="search" onSubmit={(e) => { e.preventDefault(); setPage(1); setApplied(q.trim()); }} className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1"><Field id="usr-q" label="Cari nama, email, atau NPM">{(a) => <TextInput id={a.id} value={q} onChange={(e) => setQ(e.target.value)} />}</Field></div>
        <label className="flex flex-col gap-1.5 text-label font-semibold">Peran
          <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal"><option value="">Semua</option>{Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1.5 text-label font-semibold">Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal"><option value="">Semua</option><option value="active">Aktif</option><option value="disabled">Nonaktif</option></select>
        </label>
        <Button type="submit" variant="secondary">Cari</Button>
      </form>
      {message && <Alert tone="error" title="Gagal">{message}</Alert>}
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Tidak ada akun yang cocok.</Empty> : (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-left text-label">
              <caption className="sr-only">Daftar akun</caption>
              <thead className="bg-subtle text-caption text-muted"><tr><th scope="col" className="p-3">Nama</th><th scope="col" className="p-3">Peran</th><th scope="col" className="p-3">Status</th><th scope="col" className="p-3">Dosen PA</th><th scope="col" className="p-3"><span className="sr-only">Aksi</span></th></tr></thead>
              <tbody>
                {data?.map((u) => (
                  <tr key={u.id} className="border-t border-line align-top">
                    <td className="p-3"><span className="font-semibold">{u.name}</span><br /><span className="text-caption text-muted">{u.email}{u.npm ? ` · ${u.npm}` : ""}</span></td>
                    <td className="p-3">
                      {u.role === "admin" ? <Badge tone="brand">Admin</Badge> : (
                        <select aria-label={`Peran ${u.name}`} value={u.role} onChange={(e) => patch(u, { role: e.target.value })} className="h-10 rounded-md border border-control bg-surface px-2">{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                      )}
                    </td>
                    <td className="p-3">{u.disabled ? <Badge tone="danger">Nonaktif</Badge> : <Badge tone="success">Aktif</Badge>}{!u.emailVerified && <> <Badge tone="warning">Belum verifikasi</Badge></>}</td>
                    <td className="p-3">
                      {u.npm !== null || u.role === "student" || u.role === "assistant" ? (
                        <select aria-label={`Dosen PA ${u.name}`} value={u.advisorId ?? ""} disabled={u.npm === null} onChange={(e) => assignAdvisor(u, e.target.value)} className="h-10 max-w-48 rounded-md border border-control bg-surface px-2">
                          <option value="">{u.npm === null ? "Belum isi profil" : "Belum ditetapkan"}</option>
                          {lecturers.data?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                      ) : "—"}
                    </td>
                    <td className="p-3 text-right">{u.role !== "admin" && <Button variant="tertiary" size="sm" onClick={() => patch(u, { disabled: !u.disabled })} aria-label={`${u.disabled ? "Aktifkan" : "Nonaktifkan"} ${u.name}`}>{u.disabled ? "Aktifkan" : "Nonaktifkan"}</Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
      {pagination && pagination.totalPages > 1 && <Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} />}
      <Section title="Buat akun" description="Untuk orang tanpa email kampus. Mereka menerima email untuk memilih kata sandi sendiri.">
        <InviteForm onDone={reload} />
      </Section>
    </div>
  );
}
