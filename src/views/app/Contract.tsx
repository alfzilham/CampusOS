import { PageHeader } from "../../components/ui/display";
import { StudentClassDocs } from "../../components/academic/StudentClassDocs";

export default function Contract() {
  return <><PageHeader title="Kontrak kuliah" description="Kontrak perkuliahan kelas Anda." /><StudentClassDocs kind="contract" /></>;
}
