"use client";

import { useEffect, useState } from "react";
import { Accordion, Alert, Badge, SkeletonList } from "../ui/display";
import { Switch } from "../ui/forms";
import { useOwnedClasses } from "../classes/useOwnedClasses";

const groups = [
  { title: "Komentar", items: [["kom-post", "Komentar di postingan kelas"], ["kom-mention", "Komentar yang menyebut Anda", "Saat seseorang menyebut nama Anda"], ["kom-private", "Komentar pribadi pada tugas"]] },
  { title: "Kelas dan tugas", items: [["tugas", "Tugas dan pengumuman", "Tugas, materi dan pengumuman baru dari dosen"], ["nilai", "Hasil dan nilai dikembalikan", "Saat tugas dikembalikan dengan nilai"], ["undangan", "Undangan kelas"], ["pengingat", "Pengingat tenggat", "Pengingat untuk tugas yang hampir jatuh tempo"]] },
] as const;

type Key = "email" | "kom-post" | "kom-mention" | "kom-private" | "tugas" | "nilai" | "undangan" | "pengingat";
type Preferences = Record<Key, boolean> & { classes: Record<string, boolean> };

export function ServerNotificationPreferences() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Key | null>(null);
  const [error, setError] = useState("");
  const classState = useOwnedClasses(false);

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

  async function update(patch: Partial<Preferences>, key: Key) {
    if (!preferences || pending) return;
    const previous = preferences;
    setPreferences({ ...previous, ...patch, classes: { ...previous.classes, ...patch.classes } });
    setPending(key);
    setError("");
    try {
      const response = await fetch("/api/v1/me/notification-preferences", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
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
      <p className="text-caption text-muted">Preferensi ini tersimpan di akun Anda. Saat ini notifikasi tampil di aplikasi; email dan notifikasi push belum dikirim.</p>
      {error && <Alert tone="error" title="Perubahan belum tersimpan">{error}</Alert>}
      <section aria-labelledby="set-email-server" className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
        <h2 id="set-email-server" className="pt-1 text-h3 font-bold">Notifikasi email</h2>
        <Switch checked={preferences.email} onChange={(value) => void update({ email: value }, "email")} disabled={pending !== null} label="Izinkan notifikasi email" description="Matikan untuk berhenti menerima semua email di bawah." />
      </section>
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title} className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
          <h2 className="pt-1 text-h3 font-bold">{group.title}</h2>
          <div className="mt-1 divide-y divide-line">
            {group.items.map(([rawKey, label, description]) => {
              const key = rawKey as Key;
              return <Switch key={key} checked={preferences[key] && preferences.email} onChange={(value) => void update({ [key]: value }, key)} disabled={!preferences.email || pending !== null} label={label} description={!preferences.email ? "Aktifkan Notifikasi email untuk mengubah ini." : description} />;
            })}
          </div>
        </section>
      ))}
      <section aria-labelledby="set-class-preferences" className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
        <h2 id="set-class-preferences" className="pt-1 text-h3 font-bold">Notifikasi per kelas</h2>
        <p className="text-caption text-muted">Diatur untuk kelas milik akun ini.</p>
        {classState.status === "loading" ? <SkeletonList rows={2} label="Memuat kelas" /> : classState.status === "error" ? (
          <div className="mt-3"><Alert tone="error" title="Kelas belum dapat dimuat">Preferensi per kelas belum tersedia. Periksa koneksi lalu muat ulang halaman.</Alert></div>
        ) : classState.classes.length === 0 ? (
          <p className="py-4 text-label text-muted">Belum ada kelas aktif untuk diatur.</p>
        ) : (
          <div className="mt-1 divide-y divide-line">
            {classState.classes.map((course) => {
              const checked = (preferences.classes[course.id] ?? true) && preferences.email;
              return (
                <Accordion
                  key={course.id}
                  title={<span className="block [overflow-wrap:anywhere]">{course.title}<span className="block text-caption font-medium text-muted">{course.code} · Kelas {course.section}</span></span>}
                  meta={<Badge tone={checked ? "success" : "neutral"}>{checked ? "Aktif" : "Nonaktif"}</Badge>}
                >
                  <Switch
                    checked={checked}
                    onChange={(value) => void update({ classes: { [course.id]: value } }, "email")}
                    disabled={!preferences.email || pending !== null}
                    label="Notifikasi dari kelas ini"
                    description="Postingan, tugas dan komentar di kelas ini"
                  />
                </Accordion>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
