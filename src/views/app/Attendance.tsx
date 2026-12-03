import { PageHeader } from "../../components/ui/display";
import { AttendancePanel } from "../../components/academic/AttendancePanel";

export default function Attendance() {
  return (
    <>
      <PageHeader title="Absensi" description="Status absen kelas Anda hari ini, berdasarkan jadwal contoh." />
      <AttendancePanel context="student" />
    </>
  );
}
