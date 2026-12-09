import { useState, type ReactNode } from "react";
import { Navigate, NavLink, useLocation, useNavigate } from "@/lib/router";
import { LogOut, Menu as MenuIcon, X } from "lucide-react";
import { authClient } from "../lib/auth-client";
import { staffNav, useStaffSession, type StaffRole } from "../lib/staff";
import { Brand } from "../components/Brand";
import { Button } from "../components/ui/Button";

const ROLE_LABEL: Record<StaffRole, string> = { lecturer: "Dosen", admin: "Admin", assistant: "Asisten lab" };

/** Guard and chrome for /staff. The server is the authority; this only avoids showing screens to the wrong role. */
export function StaffLayout({ children }: { children: ReactNode }) {
  const session = useStaffSession();
  const loc = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (session.status === "loading") return <main className="grid min-h-dvh place-items-center" role="status">Memeriksa sesi…</main>;
  if (session.status === "anonymous") return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (session.status === "wrong-role") return <Navigate to="/app" replace />;

  const { me } = session;
  const items = staffNav.filter((item) => item.roles.includes(me.role));

  const signOut = async () => {
    await authClient.signOut();
    navigate("/login", { replace: true });
  };

  const nav = (
    <nav aria-label="Menu staf" className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/staff"}
          onClick={() => setOpen(false)}
          className={({ isActive }) => `flex min-h-11 items-center rounded-md px-3 text-label font-semibold ${isActive ? "bg-green-soft text-primary" : "text-ink hover:bg-subtle"}`}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <a href="#staff-main" className="skip-link">Lewati ke konten</a>
      <aside className="hidden border-r border-line bg-surface p-4 lg:flex lg:flex-col lg:gap-6">
        <Brand />
        <div className="rounded-lg bg-subtle p-3 text-label">
          <p className="font-semibold">{me.name}</p>
          <p className="text-caption text-muted">{ROLE_LABEL[me.role]} · {me.email}</p>
        </div>
        {nav}
        <Button variant="secondary" className="mt-auto" icon={<LogOut aria-hidden className="size-5" />} onClick={signOut}>Keluar</Button>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 lg:hidden">
          <Brand />
          <button type="button" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-md hover:bg-subtle">
            {open ? <X aria-hidden className="size-6" /> : <MenuIcon aria-hidden className="size-6" />}
          </button>
        </header>
        {open && (
          <div className="border-b border-line bg-surface p-4 lg:hidden">
            <p className="mb-3 text-label font-semibold">{me.name} · {ROLE_LABEL[me.role]}</p>
            {nav}
            <Button variant="secondary" className="mt-4 w-full" icon={<LogOut aria-hidden className="size-5" />} onClick={signOut}>Keluar</Button>
          </div>
        )}
        <main id="staff-main" className="mx-auto w-full max-w-[1100px] flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
