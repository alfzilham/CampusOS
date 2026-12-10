import { useState } from "react";
import { Camera, Lock, ShieldCheck } from "lucide-react";
import { PageHeader, Avatar, Card, Alert } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/overlay";
import { useAppState, usePref } from "../../lib/app-state";
import { NavRow, RowGroup } from "../../components/more/rows";

type Tone = "green" | "yellow" | "forest";
const tones: { value: Tone; label: string }[] = [
  { value: "green", label: "Hijau muda" },
  { value: "yellow", label: "Kuning" },
  { value: "forest", label: "Hijau tua" },
];

export default function Profile() {
  const { user, toast } = useAppState();
  const [tone, setTone] = usePref<Tone>("cos.avatarTone", "green");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Tone>(tone);
  const [nameInfo, setNameInfo] = useState(false);
  if (!user) return null;

  const header = <PageHeader title="Profil" description="Identitas akun CampusOS Anda." />;

  const rows: [string, string][] = [
    ["Nama", user.displayName],
    ...(user.idLabel ? [["Nama pengguna", user.idLabel] as [string, string]] : []),
    ...(user.programme ? [["Program studi", user.programme] as [string, string]] : []),
    ["Email", user.email],
  ];
  return (
    <div className="mx-auto max-w-[760px]">
      {header}
      <Card className="p-5 md:p-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <Avatar initials={user.initials} size="xl" tone={tone} />
          <div className="min-w-0 flex-1">
            <p className="text-h2 font-bold [overflow-wrap:anywhere]">{user.displayName}</p>
            {user.programme && <p className="text-label text-muted">{user.programme}</p>}
          </div>
          <Button variant="secondary" icon={<Camera aria-hidden className="size-5" />} onClick={() => { setDraft(tone); setOpen(true); }}>Ubah warna avatar</Button>
        </div>
        <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-line pt-5 sm:grid-cols-[160px_minmax(0,1fr)]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-label font-semibold text-muted">{k}</dt>
              <dd className="text-body [overflow-wrap:anywhere] tabular">{v}</dd>
            </div>
          ))}
        </dl>
        <button type="button" onClick={() => setNameInfo(true)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md px-2 -ml-2 text-label font-semibold text-primary hover:bg-green-soft">
          <Lock aria-hidden className="size-4" />Mengapa identitas hanya dibaca?
        </button>
      </Card>

      <div className="mt-6">
        <RowGroup id="profil-akun" title="Akun">
          <NavRow to="/app/akun" icon={ShieldCheck} label="Kelola akun" description="Keamanan, email, sesi, data dan keluar" />
        </RowGroup>
      </div>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Ubah warna avatar"
        description="Warna avatar adalah preferensi tampilan lokal. Foto tidak diunggah atau disimpan di profil akun."
        footer={<>
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button onClick={() => { setTone(draft); setOpen(false); toast("Warna avatar diperbarui di perangkat ini.", "success"); }}>Simpan</Button>
        </>}
      >
        <fieldset>
          <legend className="mb-3 text-label font-semibold">Warna avatar</legend>
          <div className="grid grid-cols-3 gap-2">
            {tones.map((t) => (
              <label key={t.value} className={`flex cursor-pointer flex-col items-center gap-2 rounded-md border p-3 text-center text-caption font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus ${draft === t.value ? "border-primary bg-green-soft" : "border-line"}`}>
                <input type="radio" name="tone" value={t.value} checked={draft === t.value} onChange={() => setDraft(t.value)} className="sr-only" />
                <Avatar initials={user.initials} size="lg" tone={t.value} />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Dialog>

      <Dialog open={nameInfo} onClose={() => setNameInfo(false)} size="sm" title="Identitas hanya dibaca" footer={<Button onClick={() => setNameInfo(false)}>Mengerti</Button>}>
        <Alert tone="info" title="Nama dan email dari akun Anda">
          Ubah email di Kelola akun. Untuk memperbaiki nama, NPM atau program studi, hubungi admin program studi.
        </Alert>
      </Dialog>
    </div>
  );
}
