import { useState } from "react";
import { Link, useParams } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { useApi } from "../../lib/staff-api";
import { Async, DAYS, hhmm } from "../../components/staff/StaffUi";
import { PageHeader, Tabs } from "../../components/ui/display";
import type { LecturerOffering } from "./LecturerClasses";
import { AnnouncementsTab } from "./class/AnnouncementsTab";
import { AssignmentsTab } from "./class/AssignmentsTab";
import { AssistantsTab } from "./class/AssistantsTab";
import { AttendanceTab } from "./class/AttendanceTab";
import { OverviewTab } from "./class/OverviewTab";
import { RosterTab } from "./class/RosterTab";

type Tab = "ringkasan" | "peserta" | "absensi" | "tugas" | "asisten" | "pengumuman";

export default function LecturerClassDetail() {
  const { offeringId = "" } = useParams<{ offeringId: string }>();
  const { data, loading, error, reload } = useApi<LecturerOffering>(offeringId ? `/api/v1/lecturer/offerings/${offeringId}` : null);
  const [tab, setTab] = useState<Tab>("ringkasan");
  useDocumentTitle(data ? `${data.code} ${data.title}` : "Kelas");

  return (
    <div className="flex flex-col gap-6">
      <Link to="/staff/kelas" className="inline-flex min-h-11 items-center text-label font-semibold text-primary hover:underline">← Semua kelas</Link>
      <Async loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <PageHeader
              title={`${data.code} · ${data.title}`}
              description={`${data.semesterLabel} · Kelas ${data.section} · ${data.sks} SKS${data.meetings.length ? " · " + data.meetings.map((m) => `${DAYS[m.weekday]} ${hhmm(m.startMinute)}–${hhmm(m.endMinute)}`).join(", ") : ""}`}
            />
            <Tabs<Tab> label="Bagian kelas" value={tab} onChange={setTab} tabs={[{ value: "ringkasan", label: "Ringkasan" }, { value: "peserta", label: "Peserta", count: data.enrolledCount }, { value: "absensi", label: "Absensi" }, { value: "tugas", label: "Tugas" }, { value: "asisten", label: "Asisten" }, { value: "pengumuman", label: "Pengumuman" }]}>
              {tab === "ringkasan" && <OverviewTab key={data.id} offering={data} onChanged={reload} />}
              {tab === "peserta" && <RosterTab offeringId={data.id} onChanged={reload} />}
              {tab === "absensi" && <AttendanceTab offeringId={data.id} />}
              {tab === "tugas" && <AssignmentsTab offeringId={data.id} />}
              {tab === "asisten" && <AssistantsTab offeringId={data.id} />}
              {tab === "pengumuman" && <AnnouncementsTab offeringId={data.id} />}
            </Tabs>
          </>
        )}
      </Async>
    </div>
  );
}
