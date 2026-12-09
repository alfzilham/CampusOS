import { Link, useParams } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { useApi } from "../../lib/staff-api";
import { Async } from "../../components/staff/StaffUi";
import { PageHeader } from "../../components/ui/display";
import { AttendanceTab } from "./class/AttendanceTab";

interface Assisted { id: string; code: string; title: string; section: string }

export default function AssistantClass() {
  const { offeringId = "" } = useParams<{ offeringId: string }>();
  const { data, loading, error, reload } = useApi<Assisted[]>("/api/v1/assistant/offerings");
  const offering = data?.find((o) => o.id === offeringId);
  useDocumentTitle(offering ? `Absensi ${offering.code}` : "Absensi");
  return (
    <div className="flex flex-col gap-6">
      <Link to="/staff/asisten" className="inline-flex min-h-11 items-center text-label font-semibold text-primary hover:underline">← Kelas asisten</Link>
      <Async loading={loading} error={error} onRetry={reload}>
        {offering ? (
          <>
            <PageHeader title={`${offering.code} · ${offering.title}`} description={`Kelas ${offering.section} · absensi praktikum`} />
            <AttendanceTab offeringId={offering.id} />
          </>
        ) : <p className="text-muted">Kelas tidak ditemukan atau Anda tidak ditugaskan di kelas ini.</p>}
      </Async>
    </div>
  );
}
