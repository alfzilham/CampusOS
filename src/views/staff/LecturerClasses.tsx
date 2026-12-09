import { Link } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { useApi } from "../../lib/staff-api";
import { Async, DAYS, Empty, hhmm } from "../../components/staff/StaffUi";
import { Badge, PageHeader } from "../../components/ui/display";

export interface LecturerOffering {
  id: string; semesterLabel: string; code: string; title: string; section: string; sks: number; room: string | null; capacity: number | null;
  enrolledCount: number; archived: boolean; lecturerName: string | null; joinCode: string;
  meetings: { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }[];
}

export default function LecturerClasses() {
  useDocumentTitle("Kelas saya");
  const { data, loading, error, reload } = useApi<LecturerOffering[]>("/api/v1/lecturer/offerings");
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Kelas" description="Kelas yang Anda ampu. Admin melihat semua kelas." />
      <Async loading={loading} error={error} onRetry={reload}>
        {data && data.length === 0 ? <Empty>Belum ada kelas. Admin dapat menambahkan kelas melalui impor CSV.</Empty> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {data?.map((c) => (
              <li key={c.id}>
                <Link to={`/staff/kelas/${c.id}`} className="flex h-full flex-col gap-2 rounded-lg border border-line bg-surface p-4 hover:bg-subtle">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-bold">{c.code} · {c.title}</span>
                    {c.archived && <Badge tone="neutral">Arsip</Badge>}
                  </span>
                  <span className="text-caption text-muted">{c.semesterLabel} · Kelas {c.section} · {c.sks} SKS{c.lecturerName ? ` · ${c.lecturerName}` : ""}</span>
                  <span className="text-label">{c.enrolledCount}{c.capacity ? ` / ${c.capacity}` : ""} peserta{c.room ? ` · ${c.room}` : ""}</span>
                  {c.meetings.length > 0 && <span className="text-caption text-muted">{c.meetings.map((m) => `${DAYS[m.weekday]} ${hhmm(m.startMinute)}–${hhmm(m.endMinute)}`).join(", ")}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  );
}
