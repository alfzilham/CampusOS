import { useDocumentTitle } from "../../lib/hooks";
import { useApi } from "../../lib/staff-api";
import { Async, DAYS, Empty, hhmm } from "../../components/staff/StaffUi";
import { PageHeader } from "../../components/ui/display";

interface Slot { offeringId: string; code: string; title: string; section: string; weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }

export default function AssistantSchedule() {
  useDocumentTitle("Jadwal asisten");
  const { data, loading, error, reload } = useApi<Slot[]>("/api/v1/assistant/schedule");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Jadwal asisten" description="Pertemuan mingguan kelas yang Anda dampingi." />
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Belum ada jadwal. Anda belum ditugaskan di kelas mana pun.</Empty> : (
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-left text-label">
              <caption className="sr-only">Jadwal mingguan asisten</caption>
              <thead className="bg-subtle text-caption text-muted"><tr><th scope="col" className="p-3">Hari</th><th scope="col" className="p-3">Jam</th><th scope="col" className="p-3">Kelas</th><th scope="col" className="p-3">Ruang</th></tr></thead>
              <tbody>
                {data?.map((s, i) => (
                  <tr key={`${s.offeringId}-${i}`} className="border-t border-line">
                    <td className="p-3 font-semibold">{DAYS[s.weekday]}</td>
                    <td className="p-3 tabular">{hhmm(s.startMinute)}–{hhmm(s.endMinute)}</td>
                    <td className="p-3">{s.code} · {s.title} ({s.section})</td>
                    <td className="p-3">{s.room ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
    </div>
  );
}
