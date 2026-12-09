import { useState, type FormEvent } from "react";
import { api, ApiError } from "../../../lib/staff-api";
import type { LecturerOffering } from "../LecturerClasses";
import { Alert } from "../../../components/ui/display";
import { Button } from "../../../components/ui/Button";
import { Field, TextInput } from "../../../components/ui/forms";
import { Section } from "../../../components/staff/StaffUi";

export function OverviewTab({ offering, onChanged }: { offering: LecturerOffering; onChanged: () => void }) {
  const [room, setRoom] = useState(offering.room ?? "");
  const [capacity, setCapacity] = useState(offering.capacity ? String(offering.capacity) : "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [code, setCode] = useState(offering.joinCode);
  const [busy, setBusy] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setSaved(false);
    const cap = capacity.trim() === "" ? null : Number(capacity);
    if (cap !== null && (!Number.isInteger(cap) || cap < 1)) { setError("Kapasitas harus berupa bilangan bulat positif."); return; }
    setBusy(true);
    try {
      await api(`/api/v1/lecturer/offerings/${offering.id}`, { method: "PATCH", body: { room: room.trim() === "" ? null : room.trim(), capacity: cap } });
      setSaved(true);
      onChanged();
    } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  const rotate = async () => {
    setBusy(true);
    try {
      const { data } = await api<{ joinCode: string }>(`/api/v1/lecturer/offerings/${offering.id}/join-code`, { method: "POST" });
      setCode(data.joinCode);
    } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };

  return (
    <div className="flex flex-col gap-8">
      <Section title="Kode gabung" description="Bagikan kode ini agar mahasiswa dapat bergabung. Membuat kode baru menonaktifkan kode lama.">
        <div className="flex flex-wrap items-center gap-3">
          <code aria-label="Kode gabung" className="rounded-md bg-subtle px-4 py-2 text-h2 font-bold tracking-widest">{code}</code>
          <Button variant="secondary" onClick={rotate} disabled={busy}>Buat kode baru</Button>
        </div>
      </Section>
      <Section title="Pengaturan kelas">
        <form noValidate onSubmit={save} className="flex max-w-lg flex-col gap-4">
          <Field id="cls-room" label="Ruang" optional>{(a) => <TextInput id={a.id} value={room} maxLength={60} onChange={(e) => setRoom(e.target.value)} />}</Field>
          <Field id="cls-cap" label="Kapasitas" hint={`Saat ini ${offering.enrolledCount} peserta. Kosongkan untuk tanpa batas.`} error={error}>
            {(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value)} />}
          </Field>
          {saved && <Alert tone="success" title="Tersimpan">Pengaturan kelas diperbarui.</Alert>}
          <Button type="submit" disabled={busy}>Simpan</Button>
        </form>
      </Section>
    </div>
  );
}
