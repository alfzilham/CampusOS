import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "@/lib/router";
import { authClient } from "../../lib/auth-client";
import { useDocumentTitle } from "../../lib/hooks";
import { AuthShell } from "../../components/auth/AuthShell";
import { Alert } from "../../components/ui/display";
import { Field, TextInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";

/** Landing page for verification links and for requesting a new one. Responses never reveal whether an address exists. */
export default function VerifyEmail() {
  useDocumentTitle("Verifikasi email");
  const [params] = useSearchParams();
  const failed = params.has("error");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) { setError("Isi alamat email yang valid."); return; }
    setError("");
    setLoading(true);
    await authClient.sendVerificationEmail({ email: trimmed, callbackURL: "/login?verified=1" });
    setLoading(false);
    setSent(true);
  };

  return (
    <AuthShell title="Verifikasi email" description="Akun baru harus memverifikasi email kampus sebelum dapat masuk.">
      {failed && <Alert tone="error" title="Tautan tidak valid atau kedaluwarsa">Kirim ulang email verifikasi di bawah ini.</Alert>}
      {sent
        ? <Alert tone="success" title="Permintaan diterima">Jika alamat tersebut memiliki akun yang belum terverifikasi, kami telah mengirim tautan baru (berlaku 1 jam).</Alert>
        : (
          <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-busy={loading || undefined}>
            <Field id="verify-email" label="Email kampus" error={error}>
              {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : "Kirim ulang email verifikasi"}</Button>
          </form>
        )}
      <Link to="/daftar" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Belum punya akun? Daftar</Link>
    </AuthShell>
  );
}
