import { useState } from "react";
import { Database, HardDrive } from "lucide-react";
import { PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { SignOutButton } from "../../components/more/rows";
import { authClient } from "../../lib/auth-client";
import { DataSection, EmailSection, RoleRequestSection, SessionsSection } from "../../components/account/AccountSecurity";

export default function Account() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  return (
    <div className="mx-auto flex max-w-[800px] flex-col gap-8">
      <PageHeader title="Kelola akun" description="Keamanan, email, sesi, peran dan data akun Anda." />

      <section aria-labelledby="privasi">
        <h2 id="privasi" className="text-h2 font-bold">Data di perangkat ini</h2>
        <ul className="mt-3 flex flex-col gap-2">
          <li className="flex gap-3 rounded-lg border border-line bg-surface p-4">
            <Database aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="text-label"><span className="font-semibold">Sesi akun.</span> Masuk dikelola dengan cookie sesi aman. Kata sandi tidak disimpan di perangkat.</span>
          </li>
          <li className="flex gap-3 rounded-lg border border-line bg-surface p-4">
            <HardDrive aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="text-label"><span className="font-semibold">Preferensi tampilan.</span> Misalnya sidebar diciutkan dan kurangi gerakan.</span>
          </li>
        </ul>
        <p className="mt-3 text-caption text-muted">CampusOS belum terhubung otomatis ke SIM Kuliah, EdLink atau Google Classroom. Jangan memasukkan kata sandi sistem kampus lain di sini.</p>
      </section>

      <section aria-labelledby="kata-sandi" className="border-t border-line pt-6">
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
      </section>

      <EmailSection />
      <SessionsSection />
      <RoleRequestSection />
      <DataSection />

      <section aria-labelledby="sesi" className="border-t border-line pt-6">
        <h2 id="sesi" className="mb-3 text-h2 font-bold">Sesi</h2>
        <SignOutButton />
      </section>
    </div>
  );
}
