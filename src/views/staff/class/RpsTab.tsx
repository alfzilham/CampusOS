import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "../../../lib/staff-api";
import { Alert } from "../../../components/ui/display";
import { Button } from "../../../components/ui/Button";
import { Field, TextArea, TextInput } from "../../../components/ui/forms";
import { Section } from "../../../components/staff/StaffUi";

interface Week { week: string; topic: string; method: string; assessment: string }
interface RpsData { objectives: string; weeks: { week: number; topic: string; method?: string; assessment?: string }[]; references: string[] }

export function RpsTab({ offeringId }: { offeringId: string }) {
  const [objectives, setObjectives] = useState("");
  const [weeks, setWeeks] = useState<Week[]>([{ week: "1", topic: "", method: "", assessment: "" }]);
  const [references, setReferences] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api<RpsData | null>(`/api/v1/academic/offerings/${offeringId}/rps`).then(({ data }) => {
      if (!live) return;
      if (data) {
        setObjectives(data.objectives);
        setWeeks(data.weeks.map((w) => ({ week: String(w.week), topic: w.topic, method: w.method ?? "", assessment: w.assessment ?? "" })));
        setReferences(data.references.join("\n"));
      }
      setLoaded(true);
    }).catch((e: ApiError) => { if (live) { setError(e.message); setLoaded(true); } });
    return () => { live = false; };
  }, [offeringId]);

  const update = (i: number, patch: Partial<Week>) => setWeeks((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setSaved(false);
    const parsed = weeks.map((w) => ({ week: Number(w.week), topic: w.topic.trim(), ...(w.method.trim() ? { method: w.method.trim() } : {}), ...(w.assessment.trim() ? { assessment: w.assessment.trim() } : {}) }));
    if (objectives.trim().length < 10) { setError("Capaian pembelajaran minimal 10 karakter."); return; }
    if (parsed.some((w) => !Number.isInteger(w.week) || w.week < 1 || w.week > 20 || w.topic.length < 2)) { setError("Setiap pertemuan butuh nomor 1–20 dan topik."); return; }
    if (new Set(parsed.map((w) => w.week)).size !== parsed.length) { setError("Nomor pertemuan tidak boleh sama."); return; }
    setBusy(true);
    try {
      await api(`/api/v1/lecturer/offerings/${offeringId}/rps`, { method: "PUT", body: { objectives: objectives.trim(), weeks: parsed, references: references.split("\n").map((r) => r.trim()).filter(Boolean) } });
      setSaved(true);
    } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  if (!loaded) return <p role="status" className="text-muted">Memuat RPS…</p>;
  return (
    <form noValidate onSubmit={save} className="flex max-w-3xl flex-col gap-6">
      <Section title="Rencana Pembelajaran Semester" description="Mahasiswa yang terdaftar dapat membaca RPS ini.">
        <Field id="rps-obj" label="Capaian pembelajaran">{(a) => <TextArea id={a.id} maxLength={5000} value={objectives} onChange={(e) => setObjectives(e.target.value)} />}</Field>
      </Section>
      <Section title="Rencana per pertemuan">
        <ul className="flex flex-col gap-3">
          {weeks.map((w, i) => (
            <li key={i} className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-[80px_1fr_1fr_1fr_auto] sm:items-end">
              <Field id={`rps-w-${i}`} label="Minggu">{(a) => <TextInput id={a.id} inputMode="numeric" value={w.week} onChange={(e) => update(i, { week: e.target.value })} />}</Field>
              <Field id={`rps-t-${i}`} label="Topik">{(a) => <TextInput id={a.id} maxLength={200} value={w.topic} onChange={(e) => update(i, { topic: e.target.value })} />}</Field>
              <Field id={`rps-m-${i}`} label="Metode" optional>{(a) => <TextInput id={a.id} maxLength={100} value={w.method} onChange={(e) => update(i, { method: e.target.value })} />}</Field>
              <Field id={`rps-a-${i}`} label="Penilaian" optional>{(a) => <TextInput id={a.id} maxLength={200} value={w.assessment} onChange={(e) => update(i, { assessment: e.target.value })} />}</Field>
              <Button type="button" variant="tertiary" size="sm" onClick={() => setWeeks((rows) => rows.filter((_, idx) => idx !== i))} disabled={weeks.length === 1} aria-label={`Hapus minggu ${w.week}`}>Hapus</Button>
            </li>
          ))}
        </ul>
        <div><Button type="button" variant="secondary" disabled={weeks.length >= 20} onClick={() => setWeeks((rows) => [...rows, { week: String((Number(rows[rows.length - 1]?.week) || rows.length) + 1), topic: "", method: "", assessment: "" }])}>Tambah pertemuan</Button></div>
      </Section>
      <Section title="Referensi">
        <Field id="rps-ref" label="Satu referensi per baris" optional>{(a) => <TextArea id={a.id} value={references} onChange={(e) => setReferences(e.target.value)} />}</Field>
      </Section>
      {error && <Alert tone="error" urgent title="RPS belum tersimpan">{error}</Alert>}
      {saved && <Alert tone="success" title="RPS tersimpan">Mahasiswa kini dapat melihat versi terbaru.</Alert>}
      <div><Button type="submit" disabled={busy}>{busy ? "Menyimpan…" : "Simpan RPS"}</Button></div>
    </form>
  );
}
