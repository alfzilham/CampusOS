import { useRef, useState } from "react";
import { ApiError } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { Alert, PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Section } from "../../components/staff/StaffUi";

const TYPES = [
  ["semesters", "Semester", "Kode, tanggal semester, dan jendela KRS."],
  ["offerings", "Kelas", "Mata kuliah per semester dengan dosen, ruang, kapasitas, dan jadwal."],
  ["enrollments", "Pendaftaran (KRS)", "Memasukkan mahasiswa ke kelas berdasarkan NPM."],
  ["finance", "Keuangan", "Tagihan dan status pembayaran (hanya catatan, tanpa transaksi)."],
  ["grades", "Nilai", "Nilai per mahasiswa per kelas; terbit hanya jika published=true."],
] as const;
type ImportType = (typeof TYPES)[number][0];

interface Result { type: string; dryRun: boolean; committed: boolean; rows: number; created: number; updated: number; errorCount: number; errors: { row: number; message: string }[] }

async function send(type: ImportType, csv: string, dryRun: boolean): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(`/api/v1/admin/imports/${type}?dryRun=${dryRun}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "text/csv" }, body: csv });
  } catch { throw new ApiError(0, "NETWORK", "Tidak dapat terhubung ke server."); }
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, payload?.error?.code ?? "ERROR", response.status === 403 ? "Hanya admin yang dapat mengimpor data." : payload?.error?.message ?? "Impor gagal.");
  return payload.data as Result;
}

export default function AdminImport() {
  useDocumentTitle("Impor CSV");
  const [type, setType] = useState<ImportType>("semesters");
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const reset = () => { setResult(null); setError(""); };
  const onFile = async (file: File | undefined) => {
    reset();
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError("File lebih dari 2 MB."); return; }
    setFileName(file.name);
    setCsv(await file.text());
  };

  const run = async (dryRun: boolean) => {
    reset();
    if (!csv.trim()) { setError("Pilih file CSV terlebih dahulu."); return; }
    setBusy(true);
    try { setResult(await send(type, csv, dryRun)); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  const ready = result && result.dryRun && result.errorCount === 0;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Impor CSV" description="Masukkan data akademik dari file CSV. Periksa dulu (simulasi); data baru tersimpan hanya jika seluruh baris valid." />
      <Section title="1. Pilih jenis data">
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="sr-only">Jenis data</legend>
          {TYPES.map(([value, label, hint]) => (
            <label key={value} className={`flex min-h-14 cursor-pointer gap-3 rounded-lg border p-3 ${type === value ? "border-primary bg-green-soft" : "border-control bg-surface hover:bg-subtle"}`}>
              <input type="radio" name="import-type" value={value} checked={type === value} onChange={() => { setType(value); reset(); }} className="mt-1" />
              <span><span className="block font-semibold">{label}</span><span className="block text-caption text-muted">{hint}</span></span>
            </label>
          ))}
        </fieldset>
        <a href={`/api/v1/admin/imports/${type}/template`} download className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">Unduh template {TYPES.find((t) => t[0] === type)?.[1]}</a>
      </Section>
      <Section title="2. Pilih file" description="CSV UTF-8 dengan baris judul, maksimal 2 MB dan 2000 baris.">
        <div className="flex flex-wrap items-center gap-3">
          <input ref={input} id="import-file" type="file" accept=".csv,text/csv" aria-label="File CSV" onChange={(e) => onFile(e.target.files?.[0])} className="max-w-full text-label" />
          {fileName && <span className="text-caption text-muted">{fileName}</span>}
        </div>
      </Section>
      <Section title="3. Periksa dan impor">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" disabled={busy || !csv} onClick={() => run(true)}>{busy ? "Memproses…" : "Periksa (simulasi)"}</Button>
          <Button disabled={busy || !ready} onClick={() => run(false)}>Impor sekarang</Button>
        </div>
        {error && <Alert tone="error" urgent title="Gagal">{error}</Alert>}
        {result && result.errorCount > 0 && (
          <div className="flex flex-col gap-2">
            <Alert tone="error" urgent title={`${result.errorCount} baris bermasalah. Tidak ada data yang disimpan.`}>Perbaiki file lalu periksa lagi.</Alert>
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full text-left text-label">
                <caption className="sr-only">Kesalahan impor</caption>
                <thead className="bg-subtle text-caption text-muted"><tr><th scope="col" className="p-3">Baris</th><th scope="col" className="p-3">Masalah</th></tr></thead>
                <tbody>{result.errors.map((e, i) => <tr key={i} className="border-t border-line"><td className="p-3 tabular">{e.row}</td><td className="p-3">{e.message}</td></tr>)}</tbody>
              </table>
            </div>
            {result.errorCount > result.errors.length && <p className="text-caption text-muted">Menampilkan {result.errors.length} dari {result.errorCount} masalah.</p>}
          </div>
        )}
        {result && result.errorCount === 0 && (
          <Alert tone="success" title={result.committed ? "Impor selesai" : "Simulasi berhasil"}>
            {result.rows} baris: {result.created} baru, {result.updated} diperbarui.{result.committed ? "" : " Tekan “Impor sekarang” untuk menyimpan."}
          </Alert>
        )}
      </Section>
    </div>
  );
}
