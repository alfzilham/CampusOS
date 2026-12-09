import { useState, type FormEvent } from "react";
import { Link } from "@/lib/router";
import { authClient } from "../../lib/auth-client";
import { usePublicConfig } from "../../lib/public-config";
import { useDocumentTitle } from "../../lib/hooks";
import { AuthShell } from "../../components/auth/AuthShell";
import { Turnstile } from "../../components/auth/Turnstile";
import { Alert } from "../../components/ui/display";
import { Field, PasswordInput, TextInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";

export default function Register() {
  useDocumentTitle("Daftar");
  const config = usePublicConfig();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (config === undefined) return <AuthShell title="Daftar akun" description="Memuat…"><p role="status" className="text-muted">Memuat…</p></AuthShell>;
  if (!config?.signupEnabled) {
    return (
      <AuthShell title="Pendaftaran belum dibuka">
        <Alert tone="info" title="Pendaftaran mandiri belum tersedia">Akun CampusOS saat ini dibuat oleh admin. Hubungi admin kampus Anda untuk mendapatkan akun.</Alert>
      </AuthShell>
    );
  }

  const domains = config.allowedEmailDomains.map((d) => `@${d}`).join(", ");
  const needsCaptcha = Boolean(config.turnstileSiteKey);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const trimmed = email.trim().toLowerCase();
    const domainOk = config.allowedEmailDomains.some((d) => trimmed.endsWith(`@${d}`) || trimmed.endsWith(`.${d}`));
    const errs = {
      name: name.trim() ? undefined : "Isi nama lengkap.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? (domainOk ? undefined : `Gunakan email kampus (${domains}).`) : "Isi email kampus yang valid.",
      password: password.length >= 12 ? undefined : "Kata sandi minimal 12 karakter.",
    };
    setErrors(errs);
    if (errs.name || errs.email || errs.password) return;
    if (needsCaptcha && !token) { setFormError("Selesaikan verifikasi keamanan terlebih dahulu."); return; }
    setLoading(true);
    const result = await authClient.signUp.email({
      name: name.trim(), email: trimmed, password, callbackURL: "/login?verified=1",
      fetchOptions: needsCaptcha ? { headers: { "x-captcha-response": token } } : undefined,
    });
    setLoading(false);
    if (result.error) {
      setFormError(result.error.status === 429 ? "Terlalu banyak percobaan. Coba lagi sebentar lagi." : result.error.status === 400 ? `Gunakan email kampus (${domains}) dan kata sandi minimal 12 karakter.` : "Pendaftaran gagal. Coba lagi.");
      setCaptchaKey((k) => k + 1);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <AuthShell title="Periksa email Anda">
        <Alert tone="success" title="Pendaftaran diterima">Jika alamat tersebut dapat digunakan, kami telah mengirim tautan verifikasi (berlaku 1 jam). Buka tautan itu lalu masuk. Periksa folder spam bila belum terlihat.</Alert>
        <Link to="/verifikasi-email" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Kirim ulang email verifikasi</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Daftar akun CampusOS"
      description={`Gunakan email kampus (${domains}). Anda akan terdaftar sebagai mahasiswa.`}
      footer={<Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Sudah punya akun? Masuk</Link>}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-busy={loading || undefined}>
        <Field id="reg-name" label="Nama lengkap" error={errors.name}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field id="reg-email" label="Email kampus" hint={`Domain yang diterima: ${domains}`} error={errors.email}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field id="reg-password" label="Kata sandi" hint="Minimal 12 karakter." error={errors.password}>
          {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Turnstile siteKey={config.turnstileSiteKey} onToken={setToken} resetKey={captchaKey} />
        {formError && <Alert tone="error" urgent title="Pendaftaran belum berhasil">{formError}</Alert>}
        <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : "Daftar"}</Button>
      </form>
    </AuthShell>
  );
}
