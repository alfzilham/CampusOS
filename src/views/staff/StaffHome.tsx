import { Link } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { staffNav, useStaffSession } from "../../lib/staff";
import { PageHeader } from "../../components/ui/display";

export default function StaffHome() {
  useDocumentTitle("Ringkasan staf");
  const session = useStaffSession();
  if (session.status !== "ready") return null;
  const { me } = session;
  const shortcuts = staffNav.filter((item) => item.to !== "/staff" && item.roles.includes(me.role));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Halo, ${me.name}`} description={me.role === "admin" ? "Kelola pengguna, data akademik, berita, dan audit." : me.role === "assistant" ? "Kelola absensi praktikum dan lihat jadwal asisten Anda." : "Kelola kelas, absensi, penilaian, dan bimbingan Anda."} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {shortcuts.map((item) => (
          <li key={item.to}>
            <Link to={item.to} className="flex min-h-14 items-center rounded-lg border border-line bg-surface p-4 font-semibold hover:bg-subtle">{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
