import { PageHeader } from "../../components/ui/display";
import { AttendancePanel } from "../../components/academic/AttendancePanel";
import { ServerAttendance } from "../../components/attendance/ServerAttendance";
import { FeatureGate } from "../../components/FeatureGate";
import { useDemo } from "../../lib/demo";

function AttendanceContent() {
  return (
    <>
      <PageHeader title="Absensi" description="Status absen kelas Anda hari ini, berdasarkan jadwal contoh." />
      <AttendancePanel context="student" />
    </>
  );
}

export default function Attendance() {
  const { demoMode } = useDemo();
  return demoMode ? <FeatureGate feature="attendance"><AttendanceContent /></FeatureGate> : <ServerAttendance />;
}
