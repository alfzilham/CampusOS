"use client";
import { useEffect, useState } from "react";
import { Link } from "@/lib/router";
import { authClient } from "@/lib/auth-client";
import { Alert } from "@/components/ui/display";
import { Button } from "@/components/ui/Button";

interface ConsentInfo {
  clientName: string;
  redirectUri: string;
  scopes: string[];
}

const descriptions: Record<string, string> = {
  openid: "Menghubungkan identitas akun CampusOS Anda.",
  profile: "Melihat nama profil Anda.",
  offline_access: "Memperbarui sesi aplikasi dengan token refresh.",
  "tasks:read": "Membaca tugas milik akun Anda.",
  "notifications:read": "Membaca notifikasi milik akun Anda.",
  "notifications:write": "Mengubah status baca notifikasi milik akun Anda.",
  "academic:read": "Membaca metadata modul akademik CampusOS.",
};

export default function OAuthConsent() {
  const [info, setInfo] = useState<ConsentInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/auth/consent-info${window.location.search}`, { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace(`/login${window.location.search}`);
          return null;
        }
        const result = await response.json();
        if (!response.ok) throw new Error(result?.error?.message ?? "Permintaan izin tidak dapat diverifikasi.");
        return result?.data as ConsentInfo;
      })
      .then((data) => { if (active && data) setInfo(data); })
      .catch(() => { if (active) setError("Permintaan izin tidak dapat diverifikasi. Tutup halaman ini dan mulai lagi dari aplikasi."); });
    return () => { active = false; };
  }, []);

  const respond = async (accept: boolean) => {
    setBusy(true);
    const result = await authClient.oauth2.consent({ accept });
    if (result.error) {
      setError("CampusOS tidak dapat menyimpan pilihan Anda. Coba mulai proses masuk lagi.");
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[70dvh] w-full max-w-xl items-center px-4 py-10 md:px-6">
      <section className="w-full rounded-xl border border-line bg-surface p-5 md:p-8">
        <p className="text-caption font-bold uppercase tracking-wide text-primary">CampusOS · Otorisasi aplikasi</p>
        <h1 className="mt-2 text-h1 font-bold">Izinkan akses?</h1>
        {!info && !error && <p className="mt-4 text-body text-muted" role="status">Memverifikasi permintaan…</p>}
        {error && <div className="mt-5"><Alert tone="error" title="Permintaan belum dapat diproses">{error}</Alert></div>}
        {info && <>
          <p className="mt-3 text-body text-muted"><strong className="text-ink">{info.clientName}</strong> meminta akses ke akun Anda. Nama aplikasi dan alamat tujuan berasal dari aplikasi yang meminta izin; CampusOS belum memverifikasi identitas penerbitnya.</p>
          <div className="mt-5 rounded-lg border border-line bg-subtle p-4">
            <h2 className="text-label font-bold">Tujuan pengalihan</h2>
            <p className="mt-1 break-all text-caption text-muted">{info.redirectUri}</p>
          </div>
          <h2 className="mt-6 text-label font-bold">Izin yang diminta</h2>
          <ul className="mt-2 flex flex-col gap-2">
            {info.scopes.map((scope) => <li key={scope} className="rounded-lg border border-line p-3">
              <code className="text-caption font-semibold">{scope}</code>
              <p className="mt-1 text-caption text-muted">{descriptions[scope] ?? "Akses yang diminta aplikasi."}</p>
            </li>)}
          </ul>
          {!info.scopes.length && <p className="mt-2 text-caption text-muted">Aplikasi tidak meminta izin tambahan.</p>}
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" disabled={busy} onClick={() => void respond(false)}>Tolak</Button>
            <Button disabled={busy} onClick={() => void respond(true)}>{busy ? "Memproses…" : "Izinkan"}</Button>
          </div>
        </>}
        {error && <Link to="/login" className="mt-5 inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Kembali ke masuk</Link>}
      </section>
    </main>
  );
}
