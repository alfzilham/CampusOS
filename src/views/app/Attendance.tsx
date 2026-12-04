import { PageHeader } from "../../components/ui/display";
import { AttendancePanel } from "../../components/academic/AttendancePanel";
import { FeatureGate } from "../../components/FeatureGate";

function AttendanceContent() {
  return (
    <>
      <PageHeader title="Absensi" description="Status absen kelas Anda hari ini, berdasarkan jadwal contoh." />
      <AttendancePanel context="student" />
    </>
  );
}

export default function Attendance() {
  return <FeatureGate feature="attendance"><AttendanceContent /></FeatureGate>;
}
