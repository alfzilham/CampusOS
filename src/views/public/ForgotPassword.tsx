import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";
import { usePublicConfig } from "../../lib/public-config";
import { useDocumentTitle } from "../../lib/hooks";
import { AuthShell } from "../../components/auth/AuthShell";
import { Turnstile } from "../../components/auth/Turnstile";
import { Alert } from "../../components/ui/display";
import { Field, TextInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";

export default function ForgotPassword() {
  useDocumentTitle("Lupa kata sandi");
  const config = usePublicConfig();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const needsCaptcha = Boolean(config?.turnstileSiteKey);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) { setError("Isi alamat email yang valid."); return; }
    setError("");
    if (needsCaptcha && !token) { setFormError("Selesaikan verifikasi keamanan terlebih dahulu."); return; }
    setLoading(true);
    const result = await authClient.requestPasswordReset({
      email: trimmed, redirectTo: "/atur-ulang-kata-sandi",
      fetchOptions: needsCaptcha ? { headers: { "x-captcha-response": token } } : undefined,
    });
    setLoading(false);
    if (result.error) {
      setFormError(result.error.status === 429 ? "Terlalu banyak percobaan. Coba lagi sebentar lagi." : "Permintaan gagal. Coba lagi.");
      setCaptchaKey((k) => k + 1);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <AuthShell title="Periksa email Anda">
        <Alert tone="success" title="Permintaan diterima">Jika alamat tersebut terdaftar, kami telah mengirim tautan untuk mengatur ulang kata sandi (berlaku 1 jam, sekali pakai).</Alert>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Lupa kata sandi" description="Masukkan email akun Anda. Kami akan mengirim tautan untuk mengatur ulang kata sandi.">
      <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-busy={loading || undefined}>
        <Field id="forgot-email" label="Email" error={error}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Turnstile siteKey={config?.turnstileSiteKey ?? null} onToken={setToken} resetKey={captchaKey} />
        {formError && <Alert tone="error" urgent title="Permintaan belum berhasil">{formError}</Alert>}
        <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : "Kirim tautan"}</Button>
      </form>
    </AuthShell>
  );
}
