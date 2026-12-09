import { useState } from "react";
import { BookOpen, Database, GraduationCap, HardDrive, Link2Off, School, Trash2 } from "lucide-react";
import { PageHeader, Badge, Alert, SkeletonList, ErrorState, SyncNote } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/overlay";
import { useDemo, useViewState } from "../../lib/demo";
import { useRetry } from "../../components/more/useRetry";
import { SignOutButton } from "../../components/more/rows";
import { authClient } from "../../lib/auth-client";
import { DataSection, EmailSection, RoleRequestSection, SessionsSection } from "../../components/account/AccountSecurity";

const sources = [
  { id: "sim", name: "SIM Kuliah", icon: School, use: "jadwal, absensi, RPS dan kontrak kuliah" },
  { id: "edlink", name: "EdLink", icon: BookOpen, use: "kelas, berita dan obrolan" },
  { id: "classroom", name: "Google Classroom", icon: GraduationCap, use: "tugas, materi dan komentar" },
];

export default function Account() {
  const view = useViewState();
  const retry = useRetry();
  const { toast, markSynced, demoMode } = useDemo();
  const [learn, setLearn] = useState<(typeof sources)[number] | null>(null);
  const [wipe, setWipe] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const header = <PageHeader title="Kelola akun" description="Koneksi sumber data, privasi dan sesi di perangkat ini." />;
  if (view === "loading") return <div className="mx-auto max-w-[800px]">{header}<SkeletonList rows={3} label="Memuat akun" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[800px]">{header}<ErrorState title="Status akun belum dapat dimuat" onRetry={retry} /></div>;

  // Local-only action, so it works offline too.
  const clear = () => { setWipe(false); toast("Data lokal dihapus (demo).", "success"); };

  return (
    <div className="mx-auto flex max-w-[800px] flex-col gap-8">
      {header}
      {view === "stale" && <SyncNote stale onRefresh={markSynced} />}

      <section aria-labelledby="koneksi">
        <h2 id="koneksi" className="text-h2 font-bold">Koneksi sumber data</h2>
        <p className="mb-3 text-label text-muted">{demoMode ? "CampusOS belum terhubung ke sistem mana pun. Semua data yang tampil adalah data contoh." : "Sumber sistem kampus eksternal belum terhubung. Data akun dan aktivitas yang tersedia berasal dari CampusOS."}</p>
        {view === "empty" ? (
          <Alert tone="info" title="Belum ada sumber data yang dikenali">Daftar sumber data akan muncul setelah keputusan integrasi dibuat.</Alert>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {sources.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-subtle text-primary"><s.icon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-label font-semibold">{s.name}</p>
                  <Badge className="mt-1 whitespace-normal py-0.5" icon={<Link2Off aria-hidden className="size-3.5 shrink-0" />}>Belum terhubung (keputusan integrasi belum dibuat)</Badge>
                </div>
                {demoMode && <Button variant="secondary" size="sm" className="self-start sm:self-center" onClick={() => setLearn(s)}>Pelajari<span className="sr-only"> tentang {s.name}</span></Button>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="privasi">
        <h2 id="privasi" className="text-h2 font-bold">Privasi</h2>
        <p className="mb-3 text-label text-muted">{demoMode ? "Yang disimpan di perangkat ini:" : "Data akun dan perangkat:"}</p>
        <ul className="mb-4 flex flex-col gap-2">
          <li className="flex gap-3 rounded-lg border border-line bg-surface p-4">
            <Database aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="text-label"><span className="font-semibold">{demoMode ? "Sesi demo." : "Sesi akun."}</span> {demoMode ? "Peran akun contoh yang sedang dipakai. Tidak ada kata sandi." : "Akun masuk dikelola melalui sesi server. Kata sandi tidak ditampilkan di halaman ini."}</span>
          </li>
          <li className="flex gap-3 rounded-lg border border-line bg-surface p-4">
            <HardDrive aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="text-label"><span className="font-semibold">Preferensi tampilan.</span> Misalnya sidebar diciutkan, warna avatar dan kurangi gerakan.</span>
          </li>
        </ul>
        {demoMode && <Button variant="secondary" icon={<Trash2 aria-hidden className="size-5" />} onClick={() => setWipe(true)}>Hapus data lokal</Button>}
      </section>

      {!demoMode && <section aria-labelledby="kata-sandi" className="border-t border-line pt-6">
        <h2 id="kata-sandi" className="mb-2 text-h2 font-bold">Ubah kata sandi</h2>
        <p className="mb-4 text-label text-muted">Gunakan kata sandi baru minimal 12 karakter. Sesi di perangkat lain akan dikeluarkan.</p>
        <form className="flex max-w-lg flex-col gap-3" onSubmit={async (event) => {
          event.preventDefault();
          setPasswordError("");
          setPasswordMessage("");
          if (newPassword.length < 12) { setPasswordError("Kata sandi baru harus minimal 12 karakter."); return; }
          if (newPassword !== confirmPassword) { setPasswordError("Konfirmasi kata sandi tidak cocok."); return; }
          setPasswordBusy(true);
          try {
            const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
            if (result.error) throw new Error(result.error.message || "Kata sandi tidak dapat diubah.");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordMessage("Kata sandi berhasil diubah. Sesi di perangkat lain telah dikeluarkan.");
          } catch (error) {
            setPasswordError(error instanceof Error ? error.message : "Kata sandi tidak dapat diubah. Periksa kata sandi saat ini.");
          } finally {
            setPasswordBusy(false);
          }
        }}>
          <label className="flex flex-col gap-1 text-label font-medium">Kata sandi saat ini
            <input required autoComplete="current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="rounded-md border border-line bg-surface px-3 py-2 text-body" />
          </label>
          <label className="flex flex-col gap-1 text-label font-medium">Kata sandi baru
            <input required minLength={12} maxLength={128} autoComplete="new-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="rounded-md border border-line bg-surface px-3 py-2 text-body" />
          </label>
          <label className="flex flex-col gap-1 text-label font-medium">Ulangi kata sandi baru
            <input required minLength={12} maxLength={128} autoComplete="new-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="rounded-md border border-line bg-surface px-3 py-2 text-body" />
          </label>
          {passwordError && <p role="alert" className="text-label text-danger">{passwordError}</p>}
          {passwordMessage && <p role="status" className="text-label text-success">{passwordMessage}</p>}
          <Button type="submit" disabled={passwordBusy}>{passwordBusy ? "Menyimpan…" : "Ubah kata sandi"}</Button>
        </form>
      </section>}

      {!demoMode && <EmailSection />}
      {!demoMode && <SessionsSection />}
      {!demoMode && <RoleRequestSection />}
      {!demoMode && <DataSection />}

      <section aria-labelledby="sesi" className="border-t border-line pt-6">
        <h2 id="sesi" className="mb-3 text-h2 font-bold">Sesi</h2>
        <SignOutButton />
      </section>

      {demoMode && <Dialog
        open={!!learn}
        onClose={() => setLearn(null)}
        title={learn ? `Tentang ${learn.name}` : ""}
        footer={<Button onClick={() => setLearn(null)}>Mengerti</Button>}
      >
        {learn && <>
          <p className="text-body">Jika nanti terhubung, {learn.name} bisa menjadi sumber untuk {learn.use}.</p>
          <p className="mt-3 text-body">Saat ini cara menghubungkannya belum diputuskan, jadi tidak ada tombol hubungkan. CampusOS tidak akan pernah meminta kata sandi {learn.name} Anda di halaman ini.</p>
          <div className="mt-4"><Alert tone="warning" title="Jaga kata sandi Anda">Jangan memasukkan kata sandi akun kampus ke aplikasi yang tidak resmi.</Alert></div>
        </>}
      </Dialog>}

      {demoMode && <Dialog
        open={wipe}
        onClose={() => setWipe(false)}
        size="sm"
        title="Hapus data lokal?"
        description="Preferensi tampilan di perangkat ini akan dikembalikan ke bawaan. Sesi demo tetap aktif."
        footer={<>
          <Button variant="secondary" onClick={() => setWipe(false)}>Batal</Button>
          <Button variant="destructive" onClick={clear}>Hapus</Button>
        </>}
      />}
    </div>
  );
}
