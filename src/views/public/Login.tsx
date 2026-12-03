// A01 /login: demo sign-in only. Never asks for real SIM/SIMPEG credentials and never imitates a vendor login or captcha.
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "@/lib/router";
import { ArrowLeft, BookOpen, FlaskConical, GraduationCap } from "lucide-react";
import { users, type Role } from "../../lib/fixtures";
import { useDemo, useMockAction } from "../../lib/demo";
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
      <rect x="24" y="18" width="250" height="44" rx="16" fill="#F5C84C" />
      <rect x="24" y="46" width="250" height="16" fill="#F5C84C" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={58 + i * 46} cy="18" r="6" fill="#103C2D" stroke="#F7F8F4" strokeWidth="3" />)}
      {days.map((d, i) => <text key={i} x={58 + i * 46} y="48" textAnchor="middle" fontSize="13" fontWeight="700" fill="#103C2D">{d}</text>)}
      {[0, 1, 2, 3].map((r) => <line key={r} x1="40" x2="258" y1={92 + r * 36} y2={92 + r * 36} stroke="#DFE6DD" strokeWidth="2" />)}
      <rect x="38" y="74" width="40" height="30" rx="6" fill="#1B5E43" />
      <rect x="130" y="110" width="40" height="30" rx="6" fill="#E3F1E6" stroke="#1B5E43" strokeWidth="2" />
      <rect x="176" y="146" width="40" height="30" rx="6" fill="#FFF3CE" stroke="#694700" strokeWidth="2" />
      <rect x="84" y="182" width="40" height="30" rx="6" fill="#1B5E43" />
      <path d="M50 89l6 6 12-12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(240 120) rotate(18)">
        <rect width="18" height="120" rx="4" fill="#F5C84C" />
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
  const { signIn, online } = useDemo();
  const mock = useMockAction();
  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState(users.student.email);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const expired = params.get("expired") === "1";
  const next = params.get("next");

  const pick = (r: Role) => { setRole(r); setEmail(users[r].email); setErrors((e) => ({ ...e, email: undefined })); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const errs = {
      email: email.trim() ? undefined : "Isi email atau NIM demo.",
      password: password ? undefined : "Isi kata sandi. Teks apa saja diterima di mode demo.",
    };
    setErrors(errs);
    if (errs.email || errs.password) {
      document.getElementById(errs.email ? "login-email" : "login-password")?.focus();
      return;
    }
    setLoading(true);
    try {
      await mock(null);
      signIn(role);
      navigate(next && next.startsWith("/app") ? next : "/app", { replace: true });
    } catch {
      setFormError("Tidak dapat masuk karena perangkat sedang offline. Sambungkan ke internet, lalu coba lagi.");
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
            <p className="mt-1 text-body text-muted">Pilih akun demo untuk mencoba aplikasi.</p>

            <div className="mt-5 flex flex-col gap-3">
              {expired && (
                <Alert tone="warning" title="Sesi Anda telah berakhir">Masuk lagi untuk melanjutkan. Anda akan kembali ke halaman sebelumnya.</Alert>
              )}
              <Alert tone="info" title="Ini akun demo">
                Jangan masukkan akun SIM atau SIMPEG Anda yang asli. Kata sandi tidak diperiksa, disimpan atau dikirim.
              </Alert>
            </div>

            <form id="login-form" noValidate onSubmit={submit} className="mt-6 flex flex-col gap-5" aria-busy={loading || undefined}>
              <fieldset>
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
              </fieldset>

              <Field id="login-email" label="Email atau NIM" hint="Terisi otomatis dengan email akun demo." error={errors.email}>
                {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} type="text" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
              </Field>
              <Field id="login-password" label="Kata sandi" hint="Isi teks apa saja. Ini hanya demo." error={errors.password}>
                {(a) => <PasswordInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />}
              </Field>

              {formError && <Alert tone="error" urgent title="Gagal masuk">{formError}</Alert>}
              {!online && !formError && <p className="text-caption text-muted">Anda sedang offline (simulasi). Masuk demo memerlukan koneksi.</p>}

              <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Memproses…" : "Masuk demo"}</Button>
            </form>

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
