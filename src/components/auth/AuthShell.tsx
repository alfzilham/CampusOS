import type { ReactNode } from "react";
import { Link } from "@/lib/router";
import { ArrowLeft } from "lucide-react";
import { Brand } from "../Brand";

/** Centered card layout shared by sign-up, verification and recovery pages. */
export function AuthShell({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-8 md:px-6">
      <div className="w-full max-w-[440px]">
        <div className="mb-6"><Brand /></div>
        <div className="rounded-xl border border-line bg-surface p-5 md:p-7">
          <h1 className="text-h1 font-bold">{title}</h1>
          {description && <p className="mt-1 text-body text-muted">{description}</p>}
          <div className="mt-5 flex flex-col gap-5">{children}</div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-label">
            {footer}
            <Link to="/login" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-muted hover:text-ink hover:underline"><ArrowLeft aria-hidden className="size-4" />Kembali ke halaman masuk</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
