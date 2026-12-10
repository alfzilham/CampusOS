import { ShieldOff } from "lucide-react";
import { Outlet } from "@/lib/router";
import { useAppState } from "@/lib/app-state";
import { EmptyState } from "@/components/ui/display";
import { ButtonLink } from "@/components/ui/Button";

/** Role guard for lab-assistant routes (WORKFLOW §2: guard, not just a hidden menu). */
export function RequireAssistant() {
  const { user } = useAppState();
  if (user?.role !== "student-assistant")
    return (
      <>
        <h1 className="sr-only">Akses tidak tersedia</h1>
        <EmptyState icon={<ShieldOff />} title="Akses tidak tersedia" action={<ButtonLink to="/app" variant="secondary">Kembali ke beranda</ButtonLink>}>
          Peran asisten lab diperlukan untuk membuka halaman ini.
        </EmptyState>
      </>
    );
  return <Outlet />;
}
