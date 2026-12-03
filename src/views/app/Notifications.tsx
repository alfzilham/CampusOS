import { useState } from "react";
import { useNavigate } from "@/lib/router";
import { Bell, BellOff, CheckCheck, ClipboardCheck, ClipboardList, BookOpen } from "lucide-react";
import { PageHeader, SkeletonList, ErrorState, EmptyState, SyncNote, DemoTag } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Segmented } from "../../components/ui/forms";
import { useDemo, useViewState } from "../../lib/demo";
import { notifications, type Notification } from "../../lib/fixtures";
import { DEMO_NOW, sameDay, shortDate, time } from "../../lib/format";
import { useRetry } from "../../components/more/useRetry";

const kindIcon = { tugas: ClipboardList, kelas: BookOpen, absensi: ClipboardCheck };
// Read state lives on the fixture objects for the session, so the shell's unread badge agrees after navigation.
const markRead = (n: Notification) => { n.read = true; };

export default function Notifications() {
  const view = useViewState();
  const retry = useRetry();
  const { markSynced, toast } = useDemo();
  const nav = useNavigate();
  const [tab, setTab] = useState<"semua" | "belum">("semua");
  const [, rerender] = useState(0);

  const header = (all: Notification[]) => (
    <PageHeader
      title="Notifikasi"
      description={<>Pemberitahuan tugas, kelas dan absensi. <DemoTag /></>}
      actions={all.some((n) => !n.read) ? (
        <Button variant="secondary" icon={<CheckCheck aria-hidden className="size-5" />} onClick={() => { all.forEach(markRead); rerender((x) => x + 1); toast("Semua notifikasi ditandai dibaca (demo)."); }}>
          Tandai semua dibaca
        </Button>
      ) : undefined}
    />
  );
  if (view === "loading") return <div className="mx-auto max-w-[760px]">{header([])}<SkeletonList rows={4} label="Memuat notifikasi" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[760px]">{header([])}<ErrorState title="Notifikasi belum dapat dimuat" onRetry={retry} /></div>;

  const all = view === "empty" ? [] : [...notifications].sort((a, b) => b.at.getTime() - a.at.getTime());
  const unread = all.filter((n) => !n.read);
  const rows = tab === "belum" ? unread : all;
  const today = rows.filter((n) => sameDay(n.at, DEMO_NOW));
  const earlier = rows.filter((n) => !sameDay(n.at, DEMO_NOW));

  const open = (n: Notification) => { markRead(n); nav(n.href); };

  return (
    <div className="mx-auto max-w-[760px]">
      {header(all)}
      <div className="mb-5 flex flex-col gap-3">
        <Segmented label="Tampilkan notifikasi" value={tab} onChange={setTab} options={[{ value: "semua", label: "Semua", count: all.length }, { value: "belum", label: "Belum dibaca", count: unread.length }]} />
        {view === "stale" && <SyncNote stale onRefresh={markSynced} />}
      </div>

      {rows.length === 0 ? (
        tab === "belum" && all.length > 0
          ? <EmptyState icon={<CheckCheck />} title="Semua sudah dibaca" action={<Button variant="secondary" onClick={() => setTab("semua")}>Lihat semua notifikasi</Button>}>Tidak ada notifikasi yang belum dibaca.</EmptyState>
          : <EmptyState icon={<BellOff />} title="Belum ada notifikasi">Pemberitahuan tugas baru, komentar dan absensi akan muncul di sini.</EmptyState>
      ) : (
        <div className="flex flex-col gap-6">
          {([["Hari ini", today], ["Sebelumnya", earlier]] as const).map(([label, list]) => list.length > 0 && (
            <section key={label} aria-labelledby={`notif-${label}`}>
              <h2 id={`notif-${label}`} className="mb-2 text-label font-bold text-muted">{label}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
                {list.map((n) => {
                  const Icon = kindIcon[n.kind] ?? Bell;
                  return (
                    <li key={n.id}>
                      <button type="button" onClick={() => open(n)} className={`flex w-full items-start gap-3 px-4 py-3.5 text-left outline-offset-[-3px] hover:bg-subtle ${n.read ? "" : "bg-green-soft/40"}`}>
                        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-subtle text-primary"><Icon className="size-5" /></span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-label [overflow-wrap:anywhere] ${n.read ? "font-semibold" : "font-bold"}`}>{n.title}</span>
                          <span className="block text-label text-muted">{n.body}</span>
                          <time dateTime={n.at.toISOString()} className="mt-1 block text-caption text-muted tabular">{sameDay(n.at, DEMO_NOW) ? time(n.at) : `${shortDate(n.at)}, ${time(n.at)}`}</time>
                        </span>
                        {!n.read && (
                          <span className="mt-1 flex shrink-0 items-center gap-1.5 text-caption font-semibold text-primary">
                            <span aria-hidden className="size-2.5 rounded-full bg-primary" />
                            <span className="sr-only sm:not-sr-only">Belum dibaca</span>
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
