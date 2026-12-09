import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../../lib/staff-api";
import { Alert } from "../../../components/ui/display";
import { Button } from "../../../components/ui/Button";
import { Field, TextInput } from "../../../components/ui/forms";
import { Async, Empty, formatDateTime, Section } from "../../../components/staff/StaffUi";

interface RosterEntry { enrollmentId: string; enrolledAt: string; student: { id: string; name: string; npm: string | null } }

export function RosterTab({ offeringId, onChanged }: { offeringId: string; onChanged: () => void }) {
  const { data, loading, error, reload } = useApi<RosterEntry[]>(`/api/v1/lecturer/offerings/${offeringId}/roster`);
  const [npm, setNpm] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (!/^\d{6,20}$/.test(npm.trim())) { setFormError("NPM terdiri dari 6 sampai 20 angka."); return; }
    setBusy(true);
    try {
      await api(`/api/v1/lecturer/offerings/${offeringId}/roster`, { method: "POST", body: { npm: npm.trim() } });
      setNpm(""); reload(); onChanged();
    } catch (e) { setFormError((e as ApiError).message); } finally { setBusy(false); }
  };

  const remove = async (entry: RosterEntry) => {
    if (!window.confirm(`Keluarkan ${entry.student.name} dari kelas?`)) return;
    try { await api(`/api/v1/lecturer/offerings/${offeringId}/roster/${entry.enrollmentId}`, { method: "DELETE" }); reload(); onChanged(); } catch (e) { setFormError((e as ApiError).message); }
  };

  return (
    <div className="flex flex-col gap-6">
      <Section title="Tambah peserta" description="Masukkan NPM mahasiswa yang sudah melengkapi profil.">
        <form noValidate onSubmit={add} className="flex max-w-lg flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1"><Field id="roster-npm" label="NPM" error={formError}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" value={npm} onChange={(e) => setNpm(e.target.value)} />}</Field></div>
          <Button type="submit" disabled={busy}>Tambah</Button>
        </form>
      </Section>
      <Section title={`Peserta${data ? ` (${data.length})` : ""}`}>
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada peserta.</Empty> : (
            <div className="overflow-x-auto rounded-lg border border-line">
              <table className="w-full text-left text-label">
                <caption className="sr-only">Daftar peserta kelas</caption>
                <thead className="bg-subtle text-caption text-muted"><tr><th scope="col" className="p-3">Nama</th><th scope="col" className="p-3">NPM</th><th scope="col" className="p-3">Bergabung</th><th scope="col" className="p-3"><span className="sr-only">Aksi</span></th></tr></thead>
                <tbody>
                  {data?.map((e) => (
                    <tr key={e.enrollmentId} className="border-t border-line">
                      <td className="p-3 font-semibold">{e.student.name}</td>
                      <td className="p-3 tabular">{e.student.npm ?? "—"}</td>
                      <td className="p-3 text-muted">{formatDateTime(e.enrolledAt)}</td>
                      <td className="p-3 text-right"><Button variant="tertiary" size="sm" onClick={() => remove(e)} aria-label={`Keluarkan ${e.student.name}`}>Keluarkan</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Async>
        {formError && !loading && <Alert tone="error" title="Gagal">{formError}</Alert>}
      </Section>
    </div>
  );
}
