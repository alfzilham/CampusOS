import { useState, type ReactNode } from "react";
import { UserRound } from "lucide-react";
import { PageHeader, Avatar } from "../../components/ui/display";
import { Switch } from "../../components/ui/forms";
import { useAppState, usePref } from "../../lib/app-state";
import { NavRow, RowGroup } from "../../components/more/rows";
import { ServerNotificationPreferences } from "../../components/settings/ServerNotificationPreferences";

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
  const { user } = useAppState();
  const [reduceMotion, setReduceMotion] = usePref("cos.reduceMotion", false);
  const [localMsg, setLocalMsg] = useState("");

  return (
    <div className="mx-auto flex max-w-[800px] flex-col gap-6">
      <PageHeader title="Pengaturan" description="Atur notifikasi akun dan preferensi tampilan." />
      <p role="status" aria-live="polite" className="sr-only">{localMsg}</p>

      {user && (
        <RowGroup id="set-profil" title="Profil">
          <NavRow to="/app/profil" icon={UserRound} label={user.displayName} description="Lihat profil akun" meta={<Avatar initials={user.initials} size="sm" />} />
        </RowGroup>
      )}

      <ServerNotificationPreferences />

      <Group id="set-tampilan" title="Preferensi tampilan" hint="Disimpan di perangkat ini saja.">
        <Switch
          checked={reduceMotion}
          onChange={(v) => { setReduceMotion(v); setLocalMsg(`Kurangi gerakan ${v ? "aktif" : "nonaktif"}. Tersimpan di perangkat ini.`); }}
          label="Kurangi gerakan"
          description="Melengkapi pengaturan gerakan di sistem operasi Anda. Jika sistem sudah meminta gerakan dikurangi, CampusOS tetap mengikutinya."
        />
      </Group>
    </div>
  );
}
