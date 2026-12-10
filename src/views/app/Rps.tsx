import { PageHeader } from "../../components/ui/display";
import { StudentClassDocs } from "../../components/academic/StudentClassDocs";

export default function Rps() {
  return <><PageHeader title="RPS" description="Rencana Pembelajaran Semester kelas Anda." /><StudentClassDocs kind="rps" /></>;
}
