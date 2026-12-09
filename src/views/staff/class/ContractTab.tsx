import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "../../../lib/staff-api";
import { Alert } from "../../../components/ui/display";
import { Button } from "../../../components/ui/Button";
import { Field, TextArea, TextInput } from "../../../components/ui/forms";
import { Section } from "../../../components/staff/StaffUi";

interface Row { component: string; weight: string }
interface ContractData { body: string; grading: { component: string; weightPercent: number }[]; minAttendancePercent: number }

export function ContractTab({ offeringId }: { offeringId: string }) {
  const [body, setBody] = useState("");
  const [rows, setRows] = useState<Row[]>([{ component: "UTS", weight: "30" }, { component: "UAS", weight: "40" }, { component: "Tugas", weight: "30" }]);
  const [minAttendance, setMinAttendance] = useState("75");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api<ContractData | null>(`/api/v1/academic/offerings/${offeringId}/contract`).then(({ data }) => {
      if (!live) return;
      if (data) { setBody(data.body); setRows(data.grading.map((g) => ({ component: g.component, weight: String(g.weightPercent) }))); setMinAttendance(String(data.minAttendancePercent)); }
      setLoaded(true);
    }).catch((e: ApiError) => { if (live) { setError(e.message); setLoaded(true); } });
    return () => { live = false; };
  }, [offeringId]);

  const total = rows.reduce((sum, r) => sum + (Number(r.weight) || 0), 0);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setSaved(false);
    const grading = rows.map((r) => ({ component: r.component.trim(), weightPercent: Number(r.weight) }));
    const attendance = Number(minAttendance);
    if (body.trim().length < 10) { setError("Isi kontrak minimal 10 karakter."); return; }
    if (grading.some((g) => g.component.length < 2 || !Number.isInteger(g.weightPercent) || g.weightPercent < 1)) { setError("Setiap komponen butuh nama dan bobot bilangan bulat."); return; }
    if (total !== 100) { setError(`Total bobot harus 100 (saat ini ${total}).`); return; }
    if (!Number.isInteger(attendance) || attendance < 0 || attendance > 100) { setError("Kehadiran minimum 0 sampai 100."); return; }
    setBusy(true);
    try { await api(`/api/v1/lecturer/offerings/${offeringId}/contract`, { method: "PUT", body: { body: body.trim(), grading, minAttendancePercent: attendance } }); setSaved(true); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  if (!loaded) return <p role="status" className="text-muted">Memuat kontrak…</p>;
  return (
    <form noValidate onSubmit={save} className="flex max-w-3xl flex-col gap-6">
      <Section title="Kontrak kuliah" description="Aturan perkuliahan yang berlaku untuk kelas ini.">
        <Field id="ct-body" label="Isi kontrak">{(a) => <TextArea id={a.id} maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      </Section>
      <Section title="Komponen penilaian" description={`Total bobot: ${total}% (harus 100%).`}>
        <ul className="flex flex-col gap-3">
          {rows.map((r, i) => (
            <li key={i} className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
              <Field id={`ct-c-${i}`} label="Komponen">{(a) => <TextInput id={a.id} maxLength={100} value={r.component} onChange={(e) => setRows((x) => x.map((row, idx) => idx === i ? { ...row, component: e.target.value } : row))} />}</Field>
              <Field id={`ct-w-${i}`} label="Bobot (%)">{(a) => <TextInput id={a.id} inputMode="numeric" value={r.weight} onChange={(e) => setRows((x) => x.map((row, idx) => idx === i ? { ...row, weight: e.target.value } : row))} />}</Field>
              <Button type="button" variant="tertiary" size="sm" disabled={rows.length === 1} onClick={() => setRows((x) => x.filter((_, idx) => idx !== i))} aria-label={`Hapus komponen ${r.component || i + 1}`}>Hapus</Button>
            </li>
          ))}
        </ul>
        <div><Button type="button" variant="secondary" disabled={rows.length >= 15} onClick={() => setRows((x) => [...x, { component: "", weight: "" }])}>Tambah komponen</Button></div>
      </Section>
      <div className="max-w-48"><Field id="ct-att" label="Kehadiran minimum (%)">{(a) => <TextInput id={a.id} inputMode="numeric" value={minAttendance} onChange={(e) => setMinAttendance(e.target.value)} />}</Field></div>
      {error && <Alert tone="error" urgent title="Kontrak belum tersimpan">{error}</Alert>}
      {saved && <Alert tone="success" title="Kontrak tersimpan">Mahasiswa kini dapat melihat versi terbaru.</Alert>}
      <div><Button type="submit" disabled={busy}>{busy ? "Menyimpan…" : "Simpan kontrak"}</Button></div>
    </form>
  );
}
