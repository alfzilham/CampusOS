import { Navigate } from "@/lib/router";
import { useDemo } from "../../lib/demo";
import { Check, Clock, X, type LucideIcon } from "lucide-react";
import { DemoTag, PageHeader } from "../../components/ui/display";
import { TermList } from "../../components/academic/TermList";
import { assistantRows, type AssistantPresence, type AssistantRow } from "../../lib/fixtures";
import { FeatureGate } from "../../components/FeatureGate";

const presence: Record<AssistantPresence, { label: string; icon: LucideIcon; cls: string }> = {
  "tidak-masuk": { label: "Tidak masuk", icon: X, cls: "bg-danger-soft text-danger" },
  "belum-masuk": { label: "Belum masuk", icon: Clock, cls: "bg-subtle text-ink" },
  masuk: { label: "Masuk", icon: Check, cls: "bg-green-soft text-primary" },
};

function Legend() {
  return (
    <div className="rounded-lg border border-line bg-surface p-3">
      <h2 className="sr-only">Keterangan status pertemuan</h2>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-label">
        {(Object.keys(presence) as AssistantPresence[]).map((k) => {
          const p = presence[k];
          return (
            <li key={k} className="flex items-center gap-2">
              <span aria-hidden className={`inline-flex size-6 items-center justify-center rounded-full ${p.cls}`}><p.icon className="size-3.5" /></span>
              {p.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AssistantScheduleContent() {
  return (
    <>
      <PageHeader title="Jadwal asisten lab" description="Pertemuan praktikum yang Anda dampingi per semester." eyebrow={<DemoTag />} />
      <TermList<AssistantRow>
        rows={assistantRows}
        caption="Jadwal pendampingan asisten lab"
        noun="praktikum"
        searchLabel="Cari kode atau mata kuliah"
        search={(r) => `${r.code} ${r.title}`}
        emptyTitle="Belum ada jadwal pendampingan di semester ini"
        emptyText="Data contoh tidak memuat penugasan asisten lab untuk semester yang dipilih."
        before={<Legend />}
        columns={[
          { key: "code", header: "Kode", cell: (r) => <span className="tabular">{r.code}</span> },
          { key: "title", header: "Mata kuliah", primary: true, cell: (r) => r.title },
          {
            key: "meet", header: "Pertemuan",
            cell: (r) => (
              <ul className="flex flex-wrap gap-1.5">
                {r.meetings.map((m) => {
                  const p = presence[m.state];
                  return (
                    <li key={m.no} className={`inline-flex h-8 items-center gap-1 rounded-full px-2 text-caption font-semibold tabular ${p.cls}`}>
                      <p.icon aria-hidden className="size-3.5" />
                      <span aria-hidden>{m.no}</span>
                      <span className="sr-only">Pertemuan {m.no}: {p.label}</span>
                    </li>
                  );
                })}
              </ul>
            ),
          },
        ]}
      />
    </>
  );
}

export default function AssistantSchedule() {
  const { demoMode } = useDemo();
  // Real assistant work lives in the staff area.
  return demoMode ? <FeatureGate feature="assistantSchedule"><AssistantScheduleContent /></FeatureGate> : <Navigate to="/staff/asisten" replace />;
}
