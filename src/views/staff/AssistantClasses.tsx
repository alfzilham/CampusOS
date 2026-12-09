import { Link } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { useApi } from "../../lib/staff-api";
import { Async, DAYS, Empty, hhmm } from "../../components/staff/StaffUi";
import { PageHeader } from "../../components/ui/display";

interface Assisted { id: string; code: string; title: string; section: string; semesterLabel: string; room: string | null; enrolledCount: number; meetings: { weekday: number; startMinute: number; endMinute: number }[] }

export default function AssistantClasses() {
  useDocumentTitle("Kelas asisten");
  const { data, loading, error, reload } = useApi<Assisted[]>("/api/v1/assistant/offerings");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Kelas asisten" description="Kelas praktikum yang Anda dampingi. Buka sesi absensi dari halaman kelas." />
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Anda belum ditugaskan di kelas mana pun. Minta dosen pengampu menugaskan Anda.</Empty> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {data?.map((c) => (
              <li key={c.id}>
                <Link to={`/staff/asisten/${c.id}`} className="flex h-full flex-col gap-1 rounded-lg border border-line bg-surface p-4 hover:bg-subtle">
                  <span className="font-bold">{c.code} · {c.title}</span>
                  <span className="text-caption text-muted">{c.semesterLabel} · Kelas {c.section}{c.room ? ` · ${c.room}` : ""} · {c.enrolledCount} peserta</span>
                  <span className="text-caption text-muted">{c.meetings.map((m) => `${DAYS[m.weekday]} ${hhmm(m.startMinute)}–${hhmm(m.endMinute)}`).join(", ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  );
}
