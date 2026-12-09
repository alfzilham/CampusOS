import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "@/lib/router";
import { authClient } from "../../lib/auth-client";
import { useDocumentTitle } from "../../lib/hooks";
import { AuthShell } from "../../components/auth/AuthShell";
import { Alert } from "../../components/ui/display";
import { Field, PasswordInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";

export default function ResetPassword() {
  useDocumentTitle("Atur ulang kata sandi");
  const [params] = useSearchParams();
  const token = params.get("token");
  const invalidLink = params.get("error") === "INVALID_TOKEN" || !token;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (invalidLink) {
    return (
      <AuthShell title="Tautan tidak berlaku">
        <Alert tone="error" title="Tautan tidak valid atau kedaluwarsa">Minta tautan baru untuk mengatur ulang kata sandi.</Alert>
        <Link to="/lupa-kata-sandi" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Minta tautan baru</Link>
      </AuthShell>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const errs = {
      password: password.length >= 12 ? undefined : "Kata sandi minimal 12 karakter.",
      confirm: confirm === password ? undefined : "Konfirmasi tidak sama dengan kata sandi.",
    };
    setErrors(errs);
    if (errs.password || errs.confirm) return;
    setLoading(true);
    const result = await authClient.resetPassword({ newPassword: password, token });
    setLoading(false);
    if (result.error) { setFormError("Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru."); return; }
    setDone(true);
  };

  if (done) {
    return (
      <AuthShell title="Kata sandi diperbarui">
        <Alert tone="success" title="Berhasil">Semua sesi lama telah diakhiri. Masuk dengan kata sandi baru Anda.</Alert>
        <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Masuk</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Atur ulang kata sandi" description="Pilih kata sandi baru minimal 12 karakter.">
      <form noValidate onSubmit={submit} className="flex flex-col gap-5" aria-busy={loading || undefined}>
        <Field id="reset-password" label="Kata sandi baru" error={errors.password}>
          {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Field id="reset-confirm" label="Ulangi kata sandi baru" error={errors.confirm}>
          {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
        {formError && <Alert tone="error" urgent title="Gagal mengatur ulang">{formError}</Alert>}
        <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : "Simpan kata sandi"}</Button>
      </form>
    </AuthShell>
  );
}
