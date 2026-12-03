// Display + feedback + disclosure primitives shared by every page. Status is always icon + text, never colour alone.
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "@/lib/router";
import {
  AlertTriangle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock, File, FileImage, FileText,
  Info, Link2, Presentation, RefreshCw, WifiOff, X,
} from "lucide-react";
import { useDemo } from "../../lib/demo";
import { time, plainDate } from "../../lib/format";
import { Button } from "./Button";

export function Card({ children, className = "", as: As = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" | "li" } & Record<string, unknown>) {
  return <As className={`rounded-lg border border-line bg-surface ${className}`} {...rest}>{children}</As>;
}

export function SectionHeader({ title, id, action, count }: { title: string; id?: string; action?: { label: string; to: string }; count?: number }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 id={id} className="text-h2 font-bold">
        {title}
        {count !== undefined && <span className="ml-2 text-label font-semibold text-muted tabular">{count}</span>}
      </h2>
      {action && (
        <Link to={action.to} className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 -mr-2 text-label font-semibold text-primary hover:bg-green-soft">
          {action.label}<ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}

/** Content H1 for every app page; `back` adds a back link (mobile header also shows one). */
export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-label font-semibold text-muted">{eyebrow}</div>}
        <h1 className="text-h1 font-bold md:text-[30px] md:leading-[38px]">{title}</h1>
        {description && <p className="mt-1 max-w-[70ch] text-body text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-label text-muted">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-4" />}
            {it.to ? <Link to={it.to} className="rounded px-1 font-medium hover:text-ink hover:underline">{it.label}</Link>
              : <span aria-current="page" className="px-1 font-semibold text-ink">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";
const toneCls: Record<Tone, string> = {
  neutral: "bg-subtle text-ink",
  success: "bg-green-soft text-primary",
  warning: "bg-yellow-soft text-yellow-ink",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  brand: "bg-forest text-white",
};
export function Badge({ tone = "neutral", icon, children, className = "" }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return <span className={`inline-flex min-h-6 max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-semibold ${toneCls[tone]} ${className}`}>{icon}{children}</span>;
}

/** Marks fixture data / simulated results ("label demo", PROMPT §8). */
export function DemoTag({ children = "Data contoh" }: { children?: ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-dashed border-control px-2 text-caption font-semibold text-muted">{children}</span>;
}

const alertIcon = { info: Info, warning: AlertTriangle, success: CheckCircle2, error: CircleAlert };
const alertCls = { info: "bg-info-soft text-info", warning: "bg-yellow-soft text-yellow-ink", success: "bg-green-soft text-primary", error: "bg-danger-soft text-danger" };
export function Alert({ tone = "info", title, children, action, urgent }: { tone?: keyof typeof alertCls; title: string; children?: ReactNode; action?: ReactNode; urgent?: boolean }) {
  const Icon = alertIcon[tone];
  return (
    <div role={urgent ? "alert" : "status"} className={`flex gap-3 rounded-lg p-4 ${alertCls[tone]}`}>
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-label font-bold">{title}</p>
        {children && <div className="mt-0.5 text-label text-ink">{children}</div>}
        {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

/** Empty states say why the view is empty and offer one relevant action. */
export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div aria-hidden className="mb-4 flex size-16 items-center justify-center rounded-xl bg-green-soft text-primary [&>svg]:size-8">{icon}</div>
      <h2 className="text-h3 font-bold">{title}</h2>
      {children && <p className="mt-1 max-w-[42ch] text-label text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "Data belum dapat dimuat", children, onRetry }: { title?: string; children?: ReactNode; onRetry?: () => void }) {
  const { online } = useDemo();
  return (
    <div role="alert" className="flex flex-col items-center px-4 py-10 text-center">
      <div aria-hidden className="mb-4 flex size-16 items-center justify-center rounded-xl bg-danger-soft text-danger">
        {online ? <CircleAlert className="size-8" /> : <WifiOff className="size-8" />}
      </div>
      <h2 className="text-h3 font-bold">{online ? title : "Anda sedang offline"}</h2>
      <p className="mt-1 max-w-[42ch] text-label text-muted">
        {online ? children ?? "Sumber data contoh tidak merespons. Periksa koneksi lalu coba lagi." : "Hubungkan kembali perangkat ke internet, lalu coba lagi."}
      </p>
      {onRetry && <Button variant="secondary" className="mt-5" icon={<RefreshCw aria-hidden className="size-4" />} onClick={onRetry}>Coba lagi</Button>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-md bg-subtle motion-reduce:animate-none ${className}`} />;
}
/** Skeleton list with the same row height as real rows (no layout jump). */
export function SkeletonList({ rows = 4, label = "Memuat data" }: { rows?: number; label?: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}…</span>
      <ul className="flex flex-col gap-2">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="flex h-[72px] items-center gap-3 rounded-lg border border-line bg-surface px-4">
            <Skeleton className="size-10 rounded-md" />
            <div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Data terakhir diperbarui …" with a refresh action; turns into a warning when stale. */
export function SyncNote({ stale, onRefresh, refreshing }: { stale?: boolean; onRefresh?: () => void; refreshing?: boolean }) {
  const { lastSync, online } = useDemo();
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-3 py-2 text-caption ${stale ? "bg-yellow-soft text-yellow-ink" : "text-muted"}`} role="status">
      <span className="flex min-w-0 flex-1 basis-56 items-start gap-2">
        {stale ? <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" /> : <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />}
        <span>{stale ? "Data mungkin sudah usang. " : ""}Data terakhir diperbarui {plainDate(lastSync)}, {time(lastSync)} WIB</span>
      </span>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={!online || refreshing}
          className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 font-semibold text-primary hover:bg-green-soft disabled:text-muted"
        >
          <RefreshCw aria-hidden className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Memperbarui…" : online ? "Perbarui" : "Perbarui (offline)"}
        </button>
      )}
    </div>
  );
}

export function Avatar({ initials, size = "md", tone = "green" }: { initials: string; size?: "sm" | "md" | "lg" | "xl"; tone?: "green" | "yellow" | "forest" }) {
  const s = { sm: "size-8 text-[12px]", md: "size-10 text-label", lg: "size-14 text-h3", xl: "size-20 text-h2" }[size];
  const t = { green: "bg-green-soft text-primary", yellow: "bg-yellow-soft text-yellow-ink", forest: "bg-forest text-white" }[tone];
  return <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${s} ${t}`}>{initials}</span>;
}

/** Tabs with roving tabindex; the tab list scrolls locally on narrow screens (WIREFRAME C03). */
export function Tabs<T extends string>({ label, tabs, value, onChange, children }: { label: string; tabs: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; children: ReactNode }) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    let j = -1;
    if (e.key === "ArrowRight") j = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = tabs.length - 1;
    if (j < 0) return;
    e.preventDefault();
    onChange(tabs[j].value);
    refs.current[j]?.focus();
    refs.current[j]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return (
    <div>
      <div role="tablist" aria-label={label} className="hide-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
        {tabs.map((t, i) => {
          const on = t.value === value;
          return (
            <button
              key={t.value}
              ref={(n) => { refs.current[i] = n; }}
              role="tab"
              id={`${id}-t-${t.value}`}
              aria-selected={on}
              aria-controls={`${id}-p`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.value)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative inline-flex min-h-12 shrink-0 items-center gap-1.5 px-3.5 text-label whitespace-nowrap ${on ? "font-bold text-primary" : "font-medium text-muted hover:text-ink"}`}
            >
              {t.label}
              {t.count !== undefined && <span className="rounded-full bg-subtle px-1.5 text-caption tabular">{t.count}</span>}
              <span aria-hidden className={`absolute inset-x-2 bottom-0 h-[3px] rounded-t-full ${on ? "bg-primary" : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>
      <div id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-t-${value}`} tabIndex={0} className="pt-5 outline-offset-4">
        {children}
      </div>
    </div>
  );
}

export function Accordion({ title, children, defaultOpen = false, meta, headingLevel = 3 }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean; meta?: ReactNode; headingLevel?: 2 | 3 | 4 }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const H = `h${headingLevel}` as "h3";
  return (
    <div className="border-b border-line last:border-b-0">
      <H className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-14 w-full items-center gap-3 py-3 text-left text-body font-semibold"
        >
          <span className="min-w-0 flex-1">{title}</span>
          {meta}
          <ChevronDown aria-hidden className={`size-5 shrink-0 text-muted transition-transform duration-[180ms] ${open ? "rotate-180" : ""}`} />
        </button>
      </H>
      <div id={id} hidden={!open} className="pb-4">{children}</div>
    </div>
  );
}

export function Pagination({ page, pages, onPage, label = "Halaman" }: { page: number; pages: number; onPage: (p: number) => void; label?: string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label={label} className="mt-4 flex items-center justify-between gap-2">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} icon={<ChevronLeft aria-hidden className="size-4" />}>Sebelumnya</Button>
      <span className="text-label text-muted tabular" aria-live="polite">Halaman {page} dari {pages}</span>
      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Berikutnya<ChevronRight aria-hidden className="size-4" /></Button>
    </nav>
  );
}

export interface Column<R> { key: string; header: string; cell: (r: R) => ReactNode; className?: string; primary?: boolean }
/**
 * Semantic table on ≥1024 px, label/value cards below (RESPONSIVE §3: cards never drop important columns).
 */
export function ResponsiveTable<R extends { id: string }>({ caption, columns, rows, rowAction }: { caption: string; columns: Column<R>[]; rows: R[]; rowAction?: (r: R) => ReactNode }) {
  const primary = columns.find((c) => c.primary) ?? columns[0];
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-line bg-surface lg:block">
        <table className="w-full border-collapse text-left text-label">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-subtle text-muted">
            <tr>
              {columns.map((c) => <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.className ?? ""}`}>{c.header}</th>)}
              {rowAction && <th scope="col" className="px-4 py-3 font-semibold"><span className="sr-only">Aksi</span></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line align-top">
                {columns.map((c) => c === primary
                  ? <th key={c.key} scope="row" className={`px-4 py-3.5 font-semibold ${c.className ?? ""}`}>{c.cell(r)}</th>
                  : <td key={c.key} className={`px-4 py-3.5 ${c.className ?? ""}`}>{c.cell(r)}</td>)}
                {rowAction && <td className="px-4 py-2 text-right">{rowAction(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-2 lg:hidden" aria-label={caption}>
        {rows.map((r) => (
          <li key={r.id} className="rounded-lg border border-line bg-surface p-4">
            <p className="font-semibold [overflow-wrap:anywhere]">{primary.cell(r)}</p>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-label">
              {columns.filter((c) => c !== primary).map((c) => (
                <div key={c.key} className="contents">
                  <dt className="text-muted">{c.header}</dt>
                  <dd className="min-w-0 [overflow-wrap:anywhere]">{c.cell(r)}</dd>
                </div>
              ))}
            </dl>
            {rowAction && <div className="mt-3">{rowAction(r)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}

const fileIcon = { pdf: FileText, doc: FileText, link: Link2, image: FileImage, slide: Presentation } as const;
export function AttachmentRow({ name, kind, size, status, onRemove, onOpen, progress }: {
  name: string; kind: keyof typeof fileIcon; size?: string; status?: "queued" | "uploading" | "failed" | "ready"; onRemove?: () => void; onOpen?: () => void; progress?: number;
}) {
  const Icon = fileIcon[kind] ?? File;
  return (
    <div className="flex items-center gap-3 rounded-md border border-line bg-surface p-3">
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-md bg-subtle text-primary"><Icon className="size-5" /></span>
      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button type="button" onClick={onOpen} className="block max-w-full truncate text-left text-label font-semibold text-ink hover:underline">{name}</button>
        ) : <p className="truncate text-label font-semibold">{name}</p>}
        <p className="text-caption text-muted">
          {status === "uploading" ? `Mengunggah… ${progress ?? 0}%` : status === "failed" ? "Gagal diunggah (simulasi)" : status === "queued" ? "Menunggu koneksi" : [kind.toUpperCase(), size].filter(Boolean).join(" · ")}
        </p>
        {status === "uploading" && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-label={`Unggah ${name}`} aria-valuenow={progress ?? 0} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${progress ?? 0}%` }} />
          </div>
        )}
      </div>
      {status === "failed" && <Badge tone="danger" icon={<CircleAlert aria-hidden className="size-3.5" />}>Gagal</Badge>}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Hapus ${name}`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-danger">
          <X aria-hidden className="size-5" />
        </button>
      )}
    </div>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useDemo();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6">
      {toasts.map((t) => (
        <div key={t.id} className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg px-4 py-3 text-label font-semibold shadow-overlay animate-sheet-up ${t.tone === "error" ? "bg-danger text-white" : "bg-forest text-white"}`}>
          {t.tone === "error" ? <CircleAlert aria-hidden className="size-5 shrink-0" /> : t.tone === "success" ? <CheckCircle2 aria-hidden className="size-5 shrink-0 text-yellow" /> : <Info aria-hidden className="size-5 shrink-0" />}
          <span className="flex-1">{t.text}</span>
          <button type="button" onClick={() => dismissToast(t.id)} aria-label="Tutup notifikasi" className="-mr-2 inline-flex size-10 items-center justify-center rounded-md hover:bg-white/10">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
