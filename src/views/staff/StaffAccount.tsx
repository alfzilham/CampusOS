import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";
import { useDocumentTitle } from "../../lib/hooks";
import { EmailSection, SessionsSection } from "../../components/account/AccountSecurity";
import { Alert, PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Field, PasswordInput } from "../../components/ui/forms";

function PasswordSection() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setDone(false);
    if (next.length < 12) { setError("Kata sandi baru minimal 12 karakter."); return; }
    setBusy(true);
    const result = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    setBusy(false);
    if (result.error) { setError("Kata sandi saat ini tidak sesuai."); return; }
    setCurrent(""); setNext(""); setDone(true);
  };

  return (
    <section aria-labelledby="staff-password" className="border-t border-line pt-6">
      <h2 id="staff-password" className="mb-2 text-h2 font-bold">Ubah kata sandi</h2>
      <form noValidate onSubmit={submit} className="flex max-w-lg flex-col gap-3">
        <Field id="sp-current" label="Kata sandi saat ini">{(a) => <PasswordInput id={a.id} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />}</Field>
        <Field id="sp-new" label="Kata sandi baru" hint="Minimal 12 karakter. Sesi lain akan diakhiri." error={error}>{(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}</Field>
        {done && <Alert tone="success" title="Kata sandi diperbarui">Sesi di perangkat lain telah diakhiri.</Alert>}
        <Button type="submit" disabled={busy}>{busy ? "Menyimpan…" : "Ubah kata sandi"}</Button>
      </form>
    </section>
  );
}

export default function StaffAccount() {
  useDocumentTitle("Akun saya");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Akun saya" description="Kata sandi, email, dan perangkat yang sedang masuk." />
      <PasswordSection />
      <EmailSection />
      <SessionsSection />
    </div>
  );
}
