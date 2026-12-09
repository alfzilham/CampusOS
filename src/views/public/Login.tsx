// A01 /login: demo sign-in only. Never asks for real SIM/SIMPEG credentials and never imitates a vendor login or captcha.
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "@/lib/router";
import { ArrowLeft, BookOpen, FlaskConical, GraduationCap } from "lucide-react";
import { users, type Role } from "../../lib/fixtures";
import { useDemo, useMockAction } from "../../lib/demo";
import { authClient } from "../../lib/auth-client";
import { useDocumentTitle } from "../../lib/hooks";
import { Brand } from "../../components/Brand";
import { Alert, Toasts } from "../../components/ui/display";
import { Field, PasswordInput, TextInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";
import { DemoPanel, DemoPanelButton } from "../../components/DemoPanel";

const accounts: { role: Role; title: string; text: string; Icon: typeof GraduationCap }[] = [
  { role: "student", title: "Mahasiswa Demo", text: "Jadwal, kelas, tugas dan absensi mahasiswa.", Icon: GraduationCap },
  { role: "student-assistant", title: "Asisten Demo", text: "Semua fitur mahasiswa ditambah menu asisten lab.", Icon: FlaskConical },
];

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
  const { signIn, online, demoMode } = useDemo();
  const mock = useMockAction();
  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState(demoMode ? users.student.email : "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const expired = params.get("expired") === "1";
  const justVerified = params.get("verified") === "1";
  const oauthContinuation = params.has("sig") || params.has("ba_param");
  const next = params.get("next");

  const pick = (r: Role) => { setRole(r); setEmail(users[r].email); setErrors((e) => ({ ...e, email: undefined })); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setUnverified(false);
    const errs = {
      email: email.trim() ? undefined : "Isi email atau NIM.",
      password: password ? undefined : demoMode ? "Isi kata sandi demo." : "Isi kata sandi.",
    };
    setErrors(errs);
    if (errs.email || errs.password) {
      document.getElementById(errs.email ? "login-email" : "login-password")?.focus();
      return;
    }
    setLoading(true);
    try {
      if (demoMode) {
        await mock(null);
        signIn(role);
      } else {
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
      setFormError(demoMode
        ? "Tidak dapat masuk karena perangkat sedang offline. Sambungkan ke internet, lalu coba lagi."
        : "Email/NIM atau kata sandi tidak sesuai. Periksa informasi akun dan coba lagi.");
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
            Prototipe ruang akademik untuk mahasiswa. Semua isi aplikasi adalah data contoh.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 md:px-6 lg:py-12">
        <div className="w-full max-w-[440px]">
          <div className="mb-6 flex items-center justify-between gap-3 lg:hidden"><Brand /></div>
          <div className="rounded-xl border border-line bg-surface p-5 md:p-7 lg:border-0 lg:bg-transparent lg:p-0">
            <h1 className="text-h1 font-bold">Masuk ke CampusOS</h1>
            <p className="mt-1 text-body text-muted">{demoMode ? "Pilih akun demo untuk mencoba aplikasi." : "Masuk dengan email atau NIM akun CampusOS Anda."}</p>

            <div className="mt-5 flex flex-col gap-3">
              {expired && (
                <Alert tone="warning" title="Sesi Anda telah berakhir">Masuk lagi untuk melanjutkan. Anda akan kembali ke halaman sebelumnya.</Alert>
              )}
              {justVerified && <Alert tone="success" title="Email terverifikasi">Email Anda sudah terverifikasi. Silakan masuk.</Alert>}
              {demoMode
                ? <Alert tone="info" title="Ini akun demo">Jangan masukkan akun SIM atau SIMPEG Anda yang asli. Kata sandi tidak diperiksa, disimpan atau dikirim.</Alert>
                : <Alert tone="info" title="Akun CampusOS">Gunakan informasi akun yang sudah diaktifkan. Masuk demo tersedia dengan mengaktifkan flag mode demo.</Alert>}
            </div>

            <form id="login-form" noValidate onSubmit={submit} className="mt-6 flex flex-col gap-5" aria-busy={loading || undefined}>
              {demoMode && <fieldset>
                <legend className="mb-2 text-label font-semibold">Akun demo</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {accounts.map(({ role: r, title, text, Icon }) => (
                    <label key={r} className={`relative flex min-h-11 cursor-pointer gap-3 rounded-lg border p-3.5 transition-colors duration-[120ms] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${role === r ? "border-primary bg-green-soft" : "border-control bg-surface hover:bg-subtle"}`}>
                      <input type="radio" name="akun" value={r} checked={role === r} onChange={() => pick(r)} className="sr-only" />
                      <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${role === r ? "text-primary" : "text-muted"}`} />
                      <span className="min-w-0">
                        <span className="block text-label font-bold">{title}</span>
                        <span className="mt-0.5 block text-caption text-muted">{text}</span>
                      </span>
                      <span aria-hidden className={`absolute top-3 right-3 size-4 rounded-full border-2 ${role === r ? "border-primary bg-primary shadow-[inset_0_0_0_2px_#E3F1E6]" : "border-control"}`} />
                    </label>
                  ))}
                </div>
              </fieldset>}

              <Field id="login-email" label="Email atau NIM" hint={demoMode ? "Terisi otomatis dengan email akun demo." : "Masukkan email atau NIM akun yang terdaftar."} error={errors.email}>
                {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="text" autoComplete="username" inputMode={demoMode ? "email" : "text"} value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
              <Field id="login-password" label="Kata sandi" hint={demoMode ? "Isi teks apa saja. Ini hanya demo." : "Masukkan kata sandi akun CampusOS."} error={errors.password}>
                {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete={demoMode ? "off" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />}
              </Field>

              {formError && <Alert tone="error" urgent title="Gagal masuk">{formError}</Alert>}
              {unverified && <Alert tone="warning" urgent title="Email belum terverifikasi">Verifikasi email Anda lewat tautan yang kami kirim. <Link to="/verifikasi-email" className="font-semibold underline">Kirim ulang email verifikasi</Link>.</Alert>}
              {demoMode && !online && !formError && <p className="text-caption text-muted">Anda sedang offline (simulasi). Masuk demo memerlukan koneksi.</p>}

              <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : demoMode ? "Masuk demo" : "Masuk"}</Button>
            </form>

            {!demoMode && (<div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-label">
              <Link to="/lupa-kata-sandi" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Lupa kata sandi?</Link>
              <Link to="/daftar" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Daftar akun baru</Link>
            </div>)}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-label">
              <Link to="/docs/mulai" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary hover:underline"><BookOpen aria-hidden className="size-4" />Lihat panduan</Link>
              <Link to="/" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-muted hover:text-ink hover:underline"><ArrowLeft aria-hidden className="size-4" />Kembali ke halaman utama</Link>
            </div>
          </div>
          <div className="mt-6 flex justify-center"><DemoPanelButton className="text-muted" /></div>
        </div>
      </main>
      <DemoPanel />
      <Toasts />
    </div>
  );
}
