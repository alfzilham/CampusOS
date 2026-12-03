import { Link } from "@/lib/router";
import { ChevronRight } from "lucide-react";
import { PageHeader, Avatar, Badge } from "../../components/ui/display";
import { useDemo } from "../../lib/demo";
import { groups } from "../../lib/nav";
import { DemoPanelButton } from "../../components/DemoPanel";
import { NavRow, RowGroup, SignOutButton } from "../../components/more/rows";

export default function More() {
  const { user } = useDemo();
  if (!user) return null;
  const shown = groups.filter((g) => g.id !== "utama" && (!g.assistantOnly || user.role === "student-assistant"));
  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader title="Lainnya" description="Semua menu di luar navigasi utama." />

      <Link to="/app/profil" className="mb-8 flex items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:bg-subtle md:p-5">
        <Avatar initials={user.initials} size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block text-h3 font-bold [overflow-wrap:anywhere]">{user.displayName}</span>
          <span className="block text-label text-muted tabular">{user.idLabel}</span>
          <span className="block text-label text-muted">{user.programme}</span>
          {user.role === "student-assistant" && <Badge tone="info" className="mt-1.5">Asisten lab</Badge>}
        </span>
        <span className="hidden text-label font-semibold text-primary sm:inline">Lihat profil</span>
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
        <span className="sr-only">, buka profil</span>
      </Link>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-x-8">
        {shown.map((g) => (
          <RowGroup key={g.id} id={`grp-${g.id}`} title={g.label}>
            {g.items.map((it) => <NavRow key={it.to} to={it.to} icon={it.icon} label={it.label} description={it.description} />)}
          </RowGroup>
        ))}
      </div>

      <div className="mt-8 flex flex-col items-start gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-caption text-muted">Versi prototipe 0.2.0 (demo)</p>
          <DemoPanelButton />
          <p className="text-caption text-muted">Alat penguji prototipe: ubah peran, koneksi, status instalasi dan status halaman.</p>
        </div>
        <SignOutButton />
      </div>
    </div>
  );
}
