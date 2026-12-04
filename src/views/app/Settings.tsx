import { useState, type ReactNode } from "react";
import { FlaskConical, UserRound } from "lucide-react";
import { PageHeader, Accordion, Avatar, SkeletonList, ErrorState, SyncNote, Badge } from "../../components/ui/display";
import { Segmented, Switch } from "../../components/ui/forms";
import { useDemo, usePref, useViewState } from "../../lib/demo";
import { courses } from "../../lib/fixtures";
import { useRetry } from "../../components/more/useRetry";
import { NavRow, RowGroup } from "../../components/more/rows";
import { SavedSwitch, useToggleSave } from "../../components/settings/useToggleSave";
import { ServerNotificationPreferences } from "../../components/settings/ServerNotificationPreferences";

const active = courses.filter((c) => !c.archived);
const defaults: Record<string, boolean> = {
  email: true, "kom-post": true, "kom-mention": true, "kom-private": true, tugas: true, nilai: true, undangan: true, pengingat: true,
  ...Object.fromEntries(active.map((c) => [`kelas-${c.id}`, true])),
};

function Group({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
      <h2 id={id} className="pt-1 text-h3 font-bold">{title}</h2>
      {hint && <p className="text-caption text-muted">{hint}</p>}
      <div className="mt-1 divide-y divide-line">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { user, markSynced, demoMode } = useDemo();
  const view = useViewState();
  const retry = useRetry();
  const [fail, setFail] = useState(false);
  const ctl = useToggleSave(defaults, fail);
  const [reduceMotion, setReduceMotion] = usePref("cos.reduceMotion", false);
  const [textSize, setTextSize] = usePref<"normal" | "besar">("cos.textSize", "normal");
  const [localMsg, setLocalMsg] = useState("");

  const header = <PageHeader title="Pengaturan" description={demoMode ? "Atur notifikasi email dan preferensi tampilan." : "Atur notifikasi akun dan preferensi tampilan."} />;
  if (view === "loading") return <div className="mx-auto max-w-[800px]">{header}<SkeletonList rows={5} label="Memuat pengaturan" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[800px]">{header}<ErrorState title="Pengaturan belum dapat dimuat" onRetry={retry} /></div>;

  const off = !ctl.values.email;
  const why = "Aktifkan Notifikasi email untuk mengubah ini.";
  const sw = (id: string, label: string, description?: string) => <SavedSwitch id={id} label={label} description={description} ctl={ctl} disabled={off} disabledReason={why} />;
  const classes = view === "empty" ? [] : active;

  return (
    <div className="mx-auto flex max-w-[800px] flex-col gap-6">
      {header}
      {/* One polite live region for every save result (pending, saved, rollback). */}
      <p role="status" aria-live="polite" className="sr-only">{ctl.live || localMsg}</p>
      {view === "stale" && <SyncNote stale onRefresh={markSynced} />}

      {user && (
        <RowGroup id="set-profil" title="Profil">
          <NavRow to="/app/profil" icon={UserRound} label={user.displayName} description="Lihat profil dan preferensi avatar" meta={<Avatar initials={user.initials} size="sm" />} />
        </RowGroup>
      )}

      {demoMode ? <>
      <div className="rounded-lg border border-dashed border-control bg-surface px-4 md:px-5">
        <div className="flex items-center gap-2 pt-3 text-caption font-semibold text-muted"><FlaskConical aria-hidden className="size-4" />Alat uji prototipe</div>
        <Switch checked={fail} onChange={setFail} label="Simulasikan gagal" description="Penyimpanan berikutnya akan gagal sehingga pengaturan dikembalikan ke nilai sebelumnya." />
      </div>

      <Group id="set-email" title="Notifikasi email" hint="Pengaturan ini simulasi dan tidak mengirim email sungguhan.">
        <SavedSwitch id="email" label="Izinkan notifikasi email" description="Matikan untuk berhenti menerima semua email di bawah." ctl={ctl} />
      </Group>

      <Group id="set-komentar" title="Komentar">
        {sw("kom-post", "Komentar di postingan kelas")}
        {sw("kom-mention", "Komentar yang menyebut Anda", "Saat seseorang menyebut nama Anda")}
        {sw("kom-private", "Komentar pribadi pada tugas")}
      </Group>

      <Group id="set-kelas" title="Kelas dan tugas">
        {sw("tugas", "Tugas dan pengumuman", "Tugas, materi dan pengumuman baru dari dosen")}
        {sw("nilai", "Hasil dan nilai dikembalikan", "Saat tugas dikembalikan dengan nilai")}
        {sw("undangan", "Undangan kelas", "Undangan bergabung ke kelas")}
        {sw("pengingat", "Pengingat tenggat", "Pengingat untuk tugas yang hampir jatuh tempo")}
      </Group>

      <section aria-labelledby="set-perkelas" className="rounded-lg border border-line bg-surface px-4 py-3 md:px-5">
        <h2 id="set-perkelas" className="pt-1 text-h3 font-bold">Notifikasi per kelas</h2>
        <p className="text-caption text-muted">Buka kelas untuk mengatur notifikasinya sendiri.</p>
        {classes.length === 0 ? (
          <p className="py-4 text-label text-muted">Belum ada kelas aktif untuk diatur.</p>
        ) : (
          <div className="mt-1">
            {classes.map((c) => (
              <Accordion
                key={c.id}
                title={<span className="block [overflow-wrap:anywhere]">{c.title}<span className="block text-caption font-medium text-muted">{c.code} · Kelas {c.section}</span></span>}
                meta={<Badge tone={ctl.values[`kelas-${c.id}`] && !off ? "success" : "neutral"}>{ctl.values[`kelas-${c.id}`] && !off ? "Aktif" : "Nonaktif"}</Badge>}
              >
                {sw(`kelas-${c.id}`, "Notifikasi dari kelas ini", "Postingan, tugas dan komentar di kelas ini")}
              </Accordion>
            ))}
          </div>
        )}
      </section>
      </> : <ServerNotificationPreferences />}

      <Group id="set-tampilan" title="Preferensi tampilan" hint="Disimpan di perangkat ini saja.">
        <Switch
          checked={reduceMotion}
          onChange={(v) => { setReduceMotion(v); setLocalMsg(`Kurangi gerakan ${v ? "aktif" : "nonaktif"}. Tersimpan di perangkat ini.`); }}
          label="Kurangi gerakan"
          description="Melengkapi pengaturan gerakan di sistem operasi Anda. Jika sistem sudah meminta gerakan dikurangi, CampusOS tetap mengikutinya."
        />
        <div className="flex flex-col gap-3 py-3">
          <span className="text-label font-semibold" id="ukuran-teks">Ukuran teks</span>
          <Segmented
            label="Ukuran teks"
            value={textSize}
            onChange={(v) => { setTextSize(v); setLocalMsg(`Ukuran teks ${v === "besar" ? "besar" : "normal"} tersimpan di perangkat ini.`); }}
            options={[{ value: "normal", label: "Normal" }, { value: "besar", label: "Besar" }]}
          />
          <div className="rounded-md bg-subtle p-3">
            <p className="mb-1 text-caption font-semibold text-muted">Pratinjau</p>
            <p className={textSize === "besar" ? "text-[18px] leading-[28px]" : "text-body"}>Laporan Praktikum 5 dikumpulkan Rabu, 2 Desember pukul 23.59 WIB.</p>
            <p className="mt-2 text-caption text-muted">Pratinjau saja. Ukuran teks di seluruh aplikasi belum ikut berubah di prototipe ini; zoom browser tetap bisa dipakai.</p>
          </div>
        </div>
      </Group>
    </div>
  );
}
