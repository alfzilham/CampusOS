// Grouped settings-style list rows and the sign-out confirm, shared by Lainnya, Akun and Pengaturan.
import { useState, type ReactNode } from "react";
import { authClient } from "../../lib/auth-client";
import { Link, useNavigate } from "@/lib/router";
import { ChevronRight, LogOut, type LucideIcon } from "lucide-react";
import { useAppState } from "../../lib/app-state";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/overlay";

export function RowGroup({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="mb-2 px-1 text-label font-bold text-muted">{title}</h2>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">{children}</ul>
    </section>
  );
}

export function NavRow({ to, icon: Icon, label, description, meta }: { to: string; icon: LucideIcon; label: string; description?: string; meta?: ReactNode }) {
  return (
    <li>
      <Link to={to} className="flex min-h-14 items-center gap-3 px-4 py-3 outline-offset-[-3px] hover:bg-subtle">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary"><Icon className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-label font-semibold [overflow-wrap:anywhere]">{label}</span>
          {description && <span className="block text-caption text-muted">{description}</span>}
        </span>
        {meta}
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
      </Link>
    </li>
  );
}

/** "Keluar" with a confirm dialog (the shell's own dialog is private to AppLayout). */
export function SignOutButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { signOut, toast } = useAppState();
  const nav = useNavigate();
  return (
    <>
      <Button variant="secondary" className={`text-danger ${className}`} icon={<LogOut aria-hidden className="size-5" />} onClick={() => setOpen(true)}>Keluar</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title="Keluar dari CampusOS?"
        description="Sesi akun ini akan diakhiri."
        footer={<>
          <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
          <Button variant="destructive" onClick={async () => { setOpen(false); await authClient.signOut().catch(() => undefined); signOut(); nav("/login", { replace: true }); toast("Anda sudah keluar dari CampusOS."); }}>Keluar</Button>
        </>}
      />
    </>
  );
}
