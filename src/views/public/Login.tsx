// /login: CampusOS account sign-in (email or NIM). Never asks for SIM/SIMPEG credentials or imitates a vendor login.
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "@/lib/router";
import { ArrowLeft, BookOpen } from "lucide-react";
import { useAppState } from "../../lib/app-state";
import { authClient } from "../../lib/auth-client";
import { useDocumentTitle } from "../../lib/hooks";
import { Brand } from "../../components/Brand";
import { Alert, Toasts } from "../../components/ui/display";
import { Field, PasswordInput, TextInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";

/** Forest focus panel: a notebook page with a week grid, drawn in SVG. Decorative only. */
function StudyIllustration() {
  const days = ["S", "S", "R", "K", "J"];
  return (
    <svg viewBox="0 0 360 260" aria-hidden className="w-full max-w-[420px]">
      <rect x="24" y="18" width="250" height="220" rx="16" fill="#F7F8F4" />
      <rect x="24" y="18" width="250" height="44" rx="16" fill="#F9B411" />
      <rect x="24" y="46" width="250" height="16" fill="#F9B411" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={58 + i * 46} cy="18" r="6" fill="#103C2D" stroke="#F7F8F4" strokeWidth="3" />)}
      {days.map((d, i) => <text key={i} x={58 + i * 46} y="48" textAnchor="middle" fontSize="13" fontWeight="700" fill="#103C2D">{d}</text>)}
      {[0, 1, 2, 3].map((r) => <line key={r} x1="40" x2="258" y1={92 + r * 36} y2={92 + r * 36} stroke="#DFE6DD" strokeWidth="2" />)}
      <rect x="38" y="74" width="40" height="30" rx="6" fill="#13794C" />
      <rect x="130" y="110" width="40" height="30" rx="6" fill="#E3F1E6" stroke="#13794C" strokeWidth="2" />
      <rect x="176" y="146" width="40" height="30" rx="6" fill="#FFF3CE" stroke="#694700" strokeWidth="2" />
      <rect x="84" y="182" width="40" height="30" rx="6" fill="#13794C" />
      <path d="M50 89l6 6 12-12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(240 120) rotate(18)">
        <rect width="18" height="120" rx="4" fill="#F9B411" />
        <path d="M0 120l9 18 9-18z" fill="#F7F8F4" />
        <rect width="18" height="16" rx="4" fill="#C9DDD2" />
      </g>
    </svg>
  );
}

export default function Login() {
  useDocumentTitle("Masuk");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signIn } = useAppState();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const expired = params.get("expired") === "1";
  const justVerified = params.get("verified") === "1";
  const oauthContinuation = params.has("sig") || params.has("ba_param");
  const next = params.get("next");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setUnverified(false);
    const errs = {
      email: email.trim() ? undefined : "Isi email atau NIM.",
      password: password ? undefined : "Isi kata sandi.",
    };
    setErrors(errs);
    if (errs.email || errs.password) {
      document.getElementById(errs.email ? "login-email" : "login-password")?.focus();
      return;
    }
    setLoading(true);
    try {
      {
        const identifier = email.trim();
        const result = identifier.includes("@")
          ? await authClient.signIn.email({ email: identifier, password })
          : await authClient.signIn.username({ username: identifier, password });
        if (result.error) {
          if (result.error.status === 403) { setUnverified(true); setLoading(false); return; }
          throw new Error("Invalid credentials");
        }
        if (oauthContinuation) return;

        const response = await fetch("/api/v1/me", { credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error("Session could not be loaded");
        const payload = await response.json();
        const profile = payload?.data;
        if (profile?.role === "lecturer" || profile?.role === "admin") {
          navigate(next && next.startsWith("/staff") ? next : "/staff", { replace: true });
          return;
        }
        if (!profile || (profile.role !== "student" && profile.role !== "assistant")) throw new Error("Profile is unavailable");
        signIn(profile.role === "assistant" ? "student-assistant" : "student", profile);
        const profileResponse = await fetch("/api/v1/me/profile", { credentials: "same-origin", cache: "no-store" });
        if (profileResponse.ok && (await profileResponse.json())?.data === null) {
          navigate("/app/onboarding", { replace: true });
          return;
        }
      }
      navigate(next && next.startsWith("/app") ? next : "/app", { replace: true });
    } catch {
      setFormError(navigator.onLine
        ? "Email/NIM atau kata sandi tidak sesuai. Periksa informasi akun dan coba lagi."
        : "Tidak dapat masuk karena perangkat sedang offline. Sambungkan ke internet, lalu coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <a href="#login-form" className="skip-link">Lewati ke formulir masuk</a>

      <aside className="on-forest relative hidden flex-col justify-between overflow-hidden bg-forest p-10 text-white lg:flex xl:p-14">
        <Brand tone="white" />
        <div className="my-10 flex justify-center"><StudyIllustration /></div>
        <div>
          <p className="max-w-[24ch] text-[32px] leading-[40px] font-bold">Jadwal, tugas dan kelas di satu tempat.</p>
          <p className="mt-3 max-w-[44ch] text-body text-on-forest-muted">
            Ruang akademik untuk mahasiswa, dosen dan asisten.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 md:px-6 lg:py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center justify-between gap-3 lg:hidden"><Brand /></div>
          <div className="rounded-xl border border-line bg-surface p-5 md:p-7 lg:border-0 lg:bg-transparent lg:p-0">
            <h1 className="text-h1 font-bold">Masuk ke CampusOS</h1>
            <p className="mt-1 text-body text-muted">Masuk dengan email atau NIM akun CampusOS Anda.</p>

            <div className="mt-5 flex flex-col gap-3">
              {expired && (
                <Alert tone="warning" title="Sesi Anda telah berakhir">Masuk lagi untuk melanjutkan. Anda akan kembali ke halaman sebelumnya.</Alert>
              )}
              {justVerified && <Alert tone="success" title="Email terverifikasi">Email Anda sudah terverifikasi. Silakan masuk.</Alert>}
              <Alert tone="info" title="Akun CampusOS">Gunakan akun CampusOS Anda, bukan kata sandi SIM atau SIMPEG kampus.</Alert>
            </div>

            <form id="login-form" noValidate onSubmit={submit} className="mt-6 flex flex-col gap-5" aria-busy={loading || undefined}>
              <Field id="login-email" label="Email atau NIM" hint="Masukkan email atau NIM akun yang terdaftar." error={errors.email}>
                {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="text" autoComplete="username" inputMode="text" value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
              <Field id="login-password" label="Kata sandi" hint="Masukkan kata sandi akun CampusOS." error={errors.password}>
                {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
              </Field>

              {formError && <Alert tone="error" urgent title="Gagal masuk">{formError}</Alert>}
              {unverified && <Alert tone="warning" urgent title="Email belum terverifikasi">Verifikasi email Anda lewat tautan yang kami kirim. <Link to="/verifikasi-email" className="font-semibold underline">Kirim ulang email verifikasi</Link>.</Alert>}

              <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : "Masuk"}</Button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-label">
              <Link to="/lupa-kata-sandi" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Lupa kata sandi?</Link>
              <Link to="/daftar" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Daftar akun baru</Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-label">
              <Link to="/docs/mulai" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:underline"><BookOpen aria-hidden className="size-4" />Lihat panduan</Link>
              <Link to="/" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-muted hover:text-ink hover:underline"><ArrowLeft aria-hidden className="size-4" />Kembali ke halaman utama</Link>
            </div>
          </div>
        </div>
      </main>
      <Toasts />
    </div>
  );
}
