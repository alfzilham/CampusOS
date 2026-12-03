import { PageHeader } from "../../components/ui/display";
import { AttendancePanel } from "../../components/academic/AttendancePanel";

export default function AssistantAttendance() {
  return (
    <>
      <PageHeader title="Absensi asisten lab" description="Status absen pendampingan praktikum hari ini, berdasarkan jadwal contoh." />
      <AttendancePanel context="assistant" />
    </>
  );
}
