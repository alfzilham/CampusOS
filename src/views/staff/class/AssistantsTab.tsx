import { useState, type FormEvent } from "react";
import { api, ApiError, useApi } from "../../../lib/staff-api";
import { Button } from "../../../components/ui/Button";
import { Field, TextInput } from "../../../components/ui/forms";
import { Async, Empty, Section } from "../../../components/staff/StaffUi";

interface Assistant { id: string; name: string; npm: string | null; assignedAt: string }

export function AssistantsTab({ offeringId }: { offeringId: string }) {
  const { data, loading, error, reload } = useApi<Assistant[]>(`/api/v1/lecturer/offerings/${offeringId}/assistants`);
  const [npm, setNpm] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (!/^\d{6,20}$/.test(npm.trim())) { setFormError("NPM terdiri dari 6 sampai 20 angka."); return; }
    setBusy(true);
    try { await api(`/api/v1/lecturer/offerings/${offeringId}/assistants`, { method: "POST", body: { npm: npm.trim() } }); setNpm(""); reload(); } catch (e) { setFormError((e as ApiError).message); } finally { setBusy(false); }
  };
  const remove = async (a: Assistant) => {
    if (!window.confirm(`Hapus ${a.name} dari asisten kelas ini?`)) return;
    try { await api(`/api/v1/lecturer/offerings/${offeringId}/assistants/${a.id}`, { method: "DELETE" }); reload(); } catch (e) { setFormError((e as ApiError).message); }
  };

  return (
    <div className="flex flex-col gap-6">
      <Section title="Tugaskan asisten" description="Asisten dapat membuka sesi absensi dan melihat jadwal praktikum kelas ini. Pengguna harus sudah berperan asisten.">
        <form noValidate onSubmit={add} className="flex max-w-lg flex-wrap items-end gap-3">
          <div className="min-w-48 flex-1"><Field id="asst-npm" label="NPM asisten" error={formError}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" value={npm} onChange={(e) => setNpm(e.target.value)} />}</Field></div>
          <Button type="submit" disabled={busy}>Tugaskan</Button>
        </form>
      </Section>
      <Section title="Asisten kelas">
        <Async loading={loading} error={error} onRetry={reload}>
          {data && data.length === 0 ? <Empty>Belum ada asisten.</Empty> : (
            <ul className="flex flex-col gap-2">
              {data?.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3">
                  <span className="text-label"><span className="font-semibold">{a.name}</span> <span className="tabular text-muted">{a.npm ?? ""}</span></span>
                  <Button variant="tertiary" size="sm" onClick={() => remove(a)} aria-label={`Hapus asisten ${a.name}`}>Hapus</Button>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Section>
    </div>
  );
}
