import { Link, useParams } from "@/lib/router";
import { ChevronLeft, ListChecks } from "lucide-react";
import { EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { useOwnedClass } from "../../components/classes/useOwnedClass";
import { ServerClassPresence } from "../../components/attendance/ServerAttendance";

export default function ClassPresence() {
  const { id } = useParams();
  const owned = useOwnedClass(id ?? "");
  if (owned.status === "loading") return <><PageHeader title="Memuat presensi" /><SkeletonList rows={5} label="Memuat kelas" /></>;
  if (owned.status === "error") return <><PageHeader title="Presensi belum dapat dimuat" /><ErrorState title="Detail kelas belum dapat dimuat" onRetry={owned.refresh} /></>;
  const course = owned.course;
  if (owned.status === "missing" || !course) return <><PageHeader title="Kelas tidak ditemukan" /><EmptyState icon={<ListChecks />} title="Kelas tidak ditemukan" action={<ButtonLink to="/app/kelas" variant="secondary">Kembali ke daftar kelas</ButtonLink>}>Kelas ini tidak tersedia untuk akun Anda.</EmptyState></>;
  return (
    <div className="max-w-[900px]">
      <PageHeader eyebrow={`${course.code} · ${course.title}`} title="Detail presensi" description="Status kehadiran Anda per pertemuan." />
      <ServerClassPresence offeringId={course.id} />
      <Link to={`/app/kelas/${course.id}`} className="mt-6 inline-flex min-h-11 items-center gap-1 rounded-md px-2 -ml-2 text-label font-semibold text-primary hover:bg-green-soft"><ChevronLeft aria-hidden className="size-4" />Kembali ke {course.title}</Link>
    </div>
  );
}
