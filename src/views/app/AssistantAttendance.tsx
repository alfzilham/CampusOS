import { PageHeader } from "../../components/ui/display";
import { AttendancePanel } from "../../components/academic/AttendancePanel";
import { useDemo } from "../../lib/demo";
import { FeatureGate } from "../../components/FeatureGate";

function AssistantAttendanceContent() {
  const { demoMode } = useDemo();
  return (
    <>
      <PageHeader title="Absensi asisten lab" description={demoMode ? "Status absen pendampingan praktikum hari ini, berdasarkan jadwal contoh." : "API jadwal dan presensi asisten belum tersedia."} />
      <AttendancePanel context="assistant" />
    </>
  );
}

export default function AssistantAttendance() {
  return <FeatureGate feature="assistantAttendance"><AssistantAttendanceContent /></FeatureGate>;
}
