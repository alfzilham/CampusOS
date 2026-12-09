import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, PageHeader } from "../../components/ui/display";
import { Field, TextInput } from "../../components/ui/forms";
import { Button } from "../../components/ui/Button";

/** First-run profile for students: NPM, study program and cohort (entry year). Saved through the owner-scoped profile API. */
export default function Onboarding() {
  useDocumentTitle("Lengkapi profil");
  const navigate = useNavigate();
  const thisYear = new Date().getFullYear();
  const [npm, setNpm] = useState("");
  const [studyProgram, setStudyProgram] = useState("");
  const [cohort, setCohort] = useState(String(thisYear));
  const [errors, setErrors] = useState<{ npm?: string; studyProgram?: string; cohort?: string }>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/v1/me/profile", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((payload) => {
        const data = payload?.data;
        if (live && data) { setNpm(data.npm); setStudyProgram(data.studyProgram); setCohort(String(data.cohort)); }
      })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const year = Number(cohort);
    const errs = {
      npm: /^\d{6,20}$/.test(npm.trim()) ? undefined : "NPM terdiri dari 6 sampai 20 angka.",
      studyProgram: studyProgram.trim().length >= 2 ? undefined : "Isi program studi.",
      cohort: Number.isInteger(year) && year >= 2000 && year <= thisYear + 1 ? undefined : `Isi tahun angkatan antara 2000 dan ${thisYear + 1}.`,
    };
    setErrors(errs);
    if (errs.npm || errs.studyProgram || errs.cohort) return;
    setLoading(true);
    try {
      const response = await fetch("/api/v1/me/profile", {
        method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ npm: npm.trim(), studyProgram: studyProgram.trim(), cohort: year }),
      });
      if (response.status === 409) { setErrors({ npm: "NPM ini sudah terdaftar pada akun lain." }); return; }
      if (!response.ok) { setFormError("Profil belum dapat disimpan. Coba lagi."); return; }
      navigate("/app", { replace: true });
    } catch {
      setFormError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <PageHeader title="Lengkapi profil" description="Data ini dipakai untuk mencocokkan Anda dengan kelas dan angkatan." />
      <form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-5" aria-busy={loading || undefined}>
        <Field id="onb-npm" label="NPM" hint="Nomor pokok mahasiswa, hanya angka." error={errors.npm}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" autoComplete="off" value={npm} onChange={(e) => setNpm(e.target.value)} />}
        </Field>
        <Field id="onb-prodi" label="Program studi" error={errors.studyProgram}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} autoComplete="off" value={studyProgram} onChange={(e) => setStudyProgram(e.target.value)} />}
        </Field>
        <Field id="onb-cohort" label="Angkatan" hint="Tahun masuk, misalnya 2024." error={errors.cohort}>
          {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" autoComplete="off" value={cohort} onChange={(e) => setCohort(e.target.value)} />}
        </Field>
        {formError && <Alert tone="error" urgent title="Profil belum tersimpan">{formError}</Alert>}
        <Button type="submit" size="lg" loading={loading} className="w-full">{loading ? "Menyimpan…" : "Simpan dan lanjut"}</Button>
      </form>
    </div>
  );
}
