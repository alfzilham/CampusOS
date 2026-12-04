"use client";

import { useEffect, useState } from "react";
import { Alert, SkeletonList } from "../ui/display";
import { Switch } from "../ui/forms";

const groups = [
  { title: "Komentar", items: [["kom-post", "Komentar di postingan kelas"], ["kom-mention", "Komentar yang menyebut Anda", "Saat seseorang menyebut nama Anda"], ["kom-private", "Komentar pribadi pada tugas"]] },
  { title: "Kelas dan tugas", items: [["tugas", "Tugas dan pengumuman", "Tugas, materi dan pengumuman baru dari dosen"], ["nilai", "Hasil dan nilai dikembalikan", "Saat tugas dikembalikan dengan nilai"], ["undangan", "Undangan kelas"], ["pengingat", "Pengingat tenggat", "Pengingat untuk tugas yang hampir jatuh tempo"]] },
] as const;

type Key = "email" | "kom-post" | "kom-mention" | "kom-private" | "tugas" | "nilai" | "undangan" | "pengingat";
type Preferences = Record<Key, boolean>;

export function ServerNotificationPreferences() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Key | null>(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/v1/me/notification-preferences", { credentials: "same-origin", cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result?.data) throw new Error();
      setPreferences(result.data as Preferences);
    } catch {
      setError("Preferensi notifikasi belum dapat dimuat. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/me/notification-preferences", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result?.data) throw new Error();
        return result.data as Preferences;
      })
      .then(setPreferences)
      .catch(() => {
        if (!controller.signal.aborted) setError("Preferensi notifikasi belum dapat dimuat. Periksa koneksi lalu coba lagi.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  function retry() {
    setLoading(true);
    setError("");
    void load();
  }

  async function update(key: Key, value: boolean) {
    if (!preferences || pending) return;
    const previous = preferences;
    setPreferences({ ...previous, [key]: value });
    setPending(key);
    setError("");
    try {
      const response = await fetch("/api/v1/me/notification-preferences", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value }),
      });
      const result = await response.json();
      if (!response.ok || !result?.data) throw new Error();
      setPreferences(result.data as Preferences);
    } catch {
      setPreferences(previous);
      setError("Preferensi gagal disimpan. Nilai sebelumnya dipulihkan.");
    } finally {
      setPending(null);
    }
  }

  if (loading) return <SkeletonList rows={5} label="Memuat preferensi notifikasi" />;
  if (!preferences) return <div className="flex flex-col gap-3"><Alert tone="error" title="Preferensi belum tersedia">{error}</Alert><button className="self-start text-label font-semibold text-primary underline" onClick={retry}>Coba lagi</button></div>;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-caption text-muted">Preferensi ini tersimpan di akun Anda. Pengiriman notifikasi belum tersedia di prototipe.</p>
      {error && <Alert tone="error" title="Perubahan belum tersimpan">{error}</Alert>}
      <section aria-labelledby="set-email-server" className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
        <h2 id="set-email-server" className="pt-1 text-h3 font-bold">Notifikasi email</h2>
        <Switch checked={preferences.email} onChange={(value) => void update("email", value)} disabled={pending !== null} label="Izinkan notifikasi email" description="Matikan untuk berhenti menerima semua email di bawah." />
      </section>
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
          <h2 className="pt-1 text-h3 font-bold">{group.title}</h2>
          <div className="mt-1 divide-y divide-line">
            {group.items.map(([rawKey, label, description]) => {
              const key = rawKey as Key;
              return <Switch key={key} checked={preferences[key] && preferences.email} onChange={(value) => void update(key, value)} disabled={!preferences.email || pending !== null} label={label} description={!preferences.email ? "Aktifkan Notifikasi email untuk mengubah ini." : description} />;
            })}
          </div>
        </section>
      ))}
      <Alert tone="info" title="Preferensi per kelas">Pengaturan khusus per kelas belum tersedia. Perubahan di atas berlaku untuk jenis notifikasi akun.</Alert>
    </div>
  );
}
