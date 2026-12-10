import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Download, LogOut, Trash2 } from "lucide-react";
import { useNavigate } from "@/lib/router";
import { authClient } from "../../lib/auth-client";
import { useAppState } from "../../lib/app-state";
import { Alert, Badge } from "../ui/display";
import { Button } from "../ui/Button";
import { Field, PasswordInput, TextInput } from "../ui/forms";

interface SessionRow { id: string; token: string; userAgent?: string | null; ipAddress?: string | null; createdAt: Date | string }

function describeAgent(agent?: string | null) {
  if (!agent) return "Perangkat tidak dikenal";
  const browser = /Edg\//.test(agent) ? "Edge" : /Chrome\//.test(agent) ? "Chrome" : /Firefox\//.test(agent) ? "Firefox" : /Safari\//.test(agent) ? "Safari" : "Peramban";
  const os = /Android/.test(agent) ? "Android" : /iPhone|iPad/.test(agent) ? "iOS" : /Windows/.test(agent) ? "Windows" : /Mac OS/.test(agent) ? "macOS" : /Linux/.test(agent) ? "Linux" : "";
  return os ? `${browser} di ${os}` : browser;
}

export function EmailSection() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setMessage("");
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setError("Isi alamat email baru yang valid."); return; }
    setBusy(true);
    const result = await authClient.changeEmail({ newEmail: value, callbackURL: "/app/akun" });
    setBusy(false);
    if (result.error) { setError("Email baru tidak dapat dipakai. Gunakan email kampus (ac.id)."); return; }
    setEmail("");
    setMessage("Kami mengirim tautan konfirmasi ke email Anda saat ini. Buka tautan itu untuk menyelesaikan perubahan.");
  };

  return (
    <section aria-labelledby="ubah-email" className="border-t border-line pt-6">
      <h2 id="ubah-email" className="mb-2 text-h2 font-bold">Ubah email</h2>
      <p className="mb-4 text-label text-muted">Gunakan email kampus. Perubahan berlaku setelah Anda mengonfirmasi lewat email.</p>
      <form noValidate onSubmit={submit} className="flex max-w-lg flex-col gap-3">
        <Field id="new-email" label="Email baru" error={error}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        {message && <p role="status" className="text-label text-success">{message}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Mengirim…" : "Kirim konfirmasi"}</Button>
      </form>
    </section>
  );
}

export function SessionsSection() {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchSessions = useCallback(async () => {
    const [list, active] = await Promise.all([authClient.listSessions(), authClient.getSession()]);
    return { list, token: (active.data?.session as { token?: string } | undefined)?.token ?? null };
  }, []);

  const apply = useCallback((result: Awaited<ReturnType<typeof fetchSessions>>) => {
    if (result.list.error || !result.list.data) { setError("Daftar sesi tidak dapat dimuat."); return; }
    setError("");
    setSessions(result.list.data as unknown as SessionRow[]);
    setCurrent(result.token);
  }, []);

  useEffect(() => {
    let live = true;
    void fetchSessions().then((result) => { if (live) apply(result); });
    return () => { live = false; };
  }, [fetchSessions, apply]);

  const load = async () => apply(await fetchSessions());

  const revoke = async (token: string) => { await authClient.revokeSession({ token }); await load(); };
  const revokeOthers = async () => { await authClient.revokeOtherSessions(); await load(); };

  return (
    <section aria-labelledby="sesi-aktif" className="border-t border-line pt-6">
      <h2 id="sesi-aktif" className="mb-2 text-h2 font-bold">Sesi aktif</h2>
      <p className="mb-4 text-label text-muted">Perangkat yang sedang masuk ke akun Anda. Akhiri sesi yang tidak Anda kenali.</p>
      {error && <Alert tone="error" title="Gagal memuat">{error}</Alert>}
      {!sessions && !error && <p role="status" className="text-label text-muted">Memuat…</p>}
      {sessions && (
        <ul className="mb-4 flex flex-col gap-2">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-4">
              <span className="text-label">
                <span className="font-semibold">{describeAgent(s.userAgent)}</span>{" "}
                {s.token === current && <Badge tone="success">Perangkat ini</Badge>}
                <span className="mt-0.5 block text-caption text-muted">Masuk {new Date(s.createdAt).toLocaleString("id-ID")}</span>
              </span>
              {s.token !== current && <Button variant="secondary" size="sm" icon={<LogOut aria-hidden className="size-4" />} onClick={() => revoke(s.token)}>Akhiri</Button>}
            </li>
          ))}
        </ul>
      )}
      {sessions && sessions.length > 1 && <Button variant="secondary" onClick={revokeOthers}>Akhiri semua sesi lain</Button>}
    </section>
  );
}

interface DeletionStatus { pending: boolean; purgeAfter: string | null }

export function DataSection() {
  const { signOut } = useAppState();
  const navigate = useNavigate();
  const [status, setStatus] = useState<DeletionStatus | null>(null);
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/v1/me/deletion", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => { if (live && p?.data) setStatus(p.data); })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);

  const cancel = async () => {
    const response = await fetch("/api/v1/me/deletion", { method: "DELETE", credentials: "same-origin" });
    if (response.ok) setStatus((await response.json()).data);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!password) { setError("Isi kata sandi Anda."); return; }
    if (!confirmed) { setError("Centang konfirmasi terlebih dahulu."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/me/deletion", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      if (response.status === 403) { setError("Kata sandi tidak sesuai."); return; }
      if (!response.ok) { setError("Permintaan belum dapat diproses. Coba lagi."); return; }
      signOut();
      navigate("/login", { replace: true });
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="data-akun" className="border-t border-line pt-6">
      <h2 id="data-akun" className="mb-2 text-h2 font-bold">Data dan penghapusan akun</h2>
      <p className="mb-4 text-label text-muted">Unduh salinan data akun Anda, atau minta penghapusan akun. Data dihapus permanen 30 hari setelah permintaan.</p>
      <a href="/api/v1/me/export" download className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-md border border-control bg-surface px-4 text-label font-semibold hover:bg-subtle"><Download aria-hidden className="size-5" />Unduh data saya (JSON)</a>

      {status?.pending ? (
        <Alert tone="warning" title="Penghapusan akun dijadwalkan" action={<Button variant="secondary" size="sm" onClick={cancel}>Batalkan penghapusan</Button>}>
          Akun akan dihapus permanen setelah {status.purgeAfter ? new Date(status.purgeAfter).toLocaleDateString("id-ID", { dateStyle: "long" }) : "30 hari"}. Anda dapat membatalkannya sebelum tanggal itu.
        </Alert>
      ) : (
        <form noValidate onSubmit={submit} className="flex max-w-lg flex-col gap-3">
          <Field id="delete-password" label="Kata sandi saat ini" error={error}>
            {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <label className="flex min-h-11 items-start gap-2 text-label">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 size-4" />
            <span>Saya mengerti akun saya akan keluar di semua perangkat dan dihapus permanen setelah 30 hari.</span>
          </label>
          <Button type="submit" variant="destructive" icon={<Trash2 aria-hidden className="size-5" />} disabled={busy}>{busy ? "Memproses…" : "Hapus akun saya"}</Button>
        </form>
      )}
    </section>
  );
}

interface RoleRequestRow { id: string; requestedRole: "assistant" | "lecturer"; status: "pending" | "approved" | "rejected"; createdAt: string; decisionNote: string | null }

const roleLabel = { assistant: "Asisten lab", lecturer: "Dosen" } as const;
const statusLabel = { pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak" } as const;

/** Elevated roles are never self-selected: this only files a request that an admin decides. */
export function RoleRequestSection() {
  const [requests, setRequests] = useState<RoleRequestRow[]>([]);
  const [role, setRole] = useState<"assistant" | "lecturer">("assistant");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadRequests = useCallback(async () => {
    const response = await fetch("/api/v1/me/role-requests", { credentials: "same-origin", cache: "no-store" });
    return response.ok ? ((await response.json()).data as RoleRequestRow[]) : [];
  }, []);

  useEffect(() => {
    let live = true;
    void loadRequests().then((rows) => { if (live) setRequests(rows); }).catch(() => undefined);
    return () => { live = false; };
  }, [loadRequests]);

  const hasPending = requests.some((r) => r.status === "pending");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (reason.trim().length < 10) { setError("Jelaskan alasan Anda (minimal 10 karakter)."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/me/role-requests", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role, reason: reason.trim() }) });
      if (response.status === 503) { setError("Permintaan peran belum dibuka."); return; }
      if (response.status === 409) { setError("Anda masih memiliki permintaan yang menunggu keputusan."); return; }
      if (!response.ok) { setError("Permintaan belum dapat dikirim. Coba lagi."); return; }
      setReason("");
      setRequests(await loadRequests());
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="ajukan-peran" className="border-t border-line pt-6">
      <h2 id="ajukan-peran" className="mb-2 text-h2 font-bold">Ajukan peran</h2>
      <p className="mb-4 text-label text-muted">Peran asisten lab atau dosen diberikan setelah disetujui admin.</p>
      {requests.length > 0 && (
        <ul className="mb-4 flex flex-col gap-2">
          {requests.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-4 text-label">
              <span className="font-semibold">{roleLabel[r.requestedRole]}</span>
              <Badge tone={r.status === "approved" ? "success" : r.status === "rejected" ? "danger" : "warning"}>{statusLabel[r.status]}</Badge>
              {r.decisionNote && <span className="w-full text-caption text-muted">{r.decisionNote}</span>}
            </li>
          ))}
        </ul>
      )}
      {!hasPending && (
        <form noValidate onSubmit={submit} className="flex max-w-lg flex-col gap-3">
          <label className="flex flex-col gap-1 text-label font-medium">Peran
            <select value={role} onChange={(e) => setRole(e.target.value as "assistant" | "lecturer")} className="h-12 rounded-md border border-control bg-surface px-3 text-body">
              <option value="assistant">Asisten lab</option>
              <option value="lecturer">Dosen</option>
            </select>
          </label>
          <Field id="role-reason" label="Alasan" error={error}>
            {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />}
          </Field>
          <Button type="submit" disabled={busy}>{busy ? "Mengirim…" : "Kirim permintaan"}</Button>
        </form>
      )}
    </section>
  );
}
