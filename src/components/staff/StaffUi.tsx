import type { ReactNode } from "react";
import { Alert, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import type { ApiError } from "../../lib/staff-api";

/** Loading, error and empty handling shared by staff screens. */
export function Async({ loading, error, onRetry, children }: { loading: boolean; error: ApiError | null; onRetry?: () => void; children: ReactNode }) {
  if (loading) return <SkeletonList rows={3} label="Memuat data" />;
  if (error) {
    return (
      <Alert tone="error" title="Data belum dapat dimuat" action={onRetry ? <Button variant="secondary" size="sm" onClick={onRetry}>Coba lagi</Button> : undefined}>{error.message}</Alert>
    );
  }
  return <>{children}</>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-line p-6 text-center text-label text-muted">{children}</p>;
}

export const DAYS = ["", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
export const hhmm = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-h2 font-bold">{title}</h2>
        {description && <p className="text-label text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
