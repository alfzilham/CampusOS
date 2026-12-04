import { PageHeader } from "../../components/ui/display";
import { AttendancePanel } from "../../components/academic/AttendancePanel";
import { useDemo } from "../../lib/demo";

export default function AssistantAttendance() {
  const { demoMode } = useDemo();
  return (
    <>
      <PageHeader title="Absensi asisten lab" description={demoMode ? "Status absen pendampingan praktikum hari ini, berdasarkan jadwal contoh." : "API jadwal dan presensi asisten belum tersedia."} />
      <AttendancePanel context="assistant" />
    </>
  );
}
