// Overlays: Dialog / Sheet / Drawer (native <dialog> for focus trap, inert page and Escape), Menu, Popover, Tooltip.
import {
  Children, cloneElement, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type ReactElement, type ReactNode,
} from "react";
import { Link } from "@/lib/router";
import { X } from "lucide-react";

let locks = 0;
function lockScroll() {
  if (locks++ === 0) document.documentElement.style.overflow = "hidden";
  return () => { if (--locks === 0) document.documentElement.style.overflow = ""; };
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** dialog: centred; sheet: bottom on mobile, centred on ≥768; drawer: left side panel. */
  variant?: "dialog" | "sheet" | "drawer";
  /** Prevents closing while a mock request runs (WORKFLOW §5: confirm dialog stays until result or cancel). */
  busy?: boolean;
  size?: "sm" | "md" | "lg";
  hideTitle?: boolean;
}

export function Dialog({ open, onClose, title, description, children, footer, variant = "dialog", busy, size = "md", hideTitle }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement as HTMLElement;
      d.showModal();
      const unlock = lockScroll();
      return () => {
        unlock();
        if (d.open) d.close();
        // Restore focus to the trigger (DESIGN §4 dialog rules).
        requestAnimationFrame(() => returnTo.current?.focus?.());
      };
    }
  }, [open]);

  const width = size === "sm" ? "md:max-w-[420px]" : size === "lg" ? "md:max-w-[720px]" : "md:max-w-[540px]";
  const shape =
    variant === "drawer"
      ? "m-0 h-dvh max-h-none w-[min(320px,88vw)] max-w-none rounded-r-2xl animate-drawer-in"
      : variant === "sheet"
        ? `mx-0 mt-auto mb-0 w-full max-w-none max-h-[90dvh] rounded-t-2xl animate-sheet-up md:m-auto md:rounded-xl md:w-[calc(100%-48px)] ${width}`
        : `m-auto w-[calc(100%-32px)] ${width} max-h-[85dvh] rounded-xl animate-pop-in`;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => { e.preventDefault(); if (!busy) onClose(); }}
      onClick={(e) => { if (e.target === ref.current && !busy) onClose(); }}
      className={`bg-surface p-0 text-ink shadow-overlay backdrop:animate-fade-in ${shape}`}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          {variant === "sheet" && <div aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-line md:hidden" />}
          <div className="flex items-start gap-3 px-5 pt-4 pb-2">
            <div className="min-w-0 flex-1 pt-2">
              <h2 id={titleId} className={hideTitle ? "sr-only" : "text-h3 font-bold"}>{title}</h2>
              {description && <p id={descId} className="mt-1 text-label text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Tutup"
              className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-subtle disabled:opacity-40"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
          {footer && <div className="safe-bottom flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

/** Hover (fine pointers) or keyboard focus shows the label; never the only way to learn what a control does. */
export function Tooltip({ label, children, side = "top" }: { label: string; children: ReactElement; side?: "top" | "right" | "bottom" }) {
  const [show, setShow] = useState(false);
  const pos =
    side === "right" ? "left-full top-1/2 ml-2 -translate-y-1/2" : side === "bottom" ? "top-full left-1/2 mt-2 -translate-x-1/2" : "bottom-full left-1/2 mb-2 -translate-x-1/2";
  return (
    <span
      className="relative inline-flex"
      onPointerEnter={(e) => e.pointerType === "mouse" && setShow(true)}
      onPointerLeave={() => setShow(false)}
      onFocus={(e) => { if ((e.target as HTMLElement).matches(":focus-visible")) setShow(true); }}
      onBlur={() => setShow(false)}
      onKeyDown={(e) => e.key === "Escape" && setShow(false)}
    >
      {children}
      {show && (
        <span aria-hidden className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-sm bg-forest px-2 py-1 text-caption font-semibold text-white shadow-float animate-fade-in ${pos}`}>
          {label}
        </span>
      )}
    </span>
  );
}

function useOutside(open: boolean, close: () => void, root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close, root]);
}

export type MenuItem =
  | { label: string; icon?: ReactNode; to: string; tone?: "danger" }
  | { label: string; icon?: ReactNode; onSelect: () => void; tone?: "danger" };

/** Menu button pattern: arrow keys, Home/End, Escape returns focus, Tab and outside click close. */
export function Menu({ trigger, items, align = "end", label }: { trigger: ReactElement<Record<string, unknown>>; items: MenuItem[]; align?: "start" | "end"; label: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useCallback((refocus = false) => { setOpen(false); if (refocus) root.current?.querySelector<HTMLElement>("[aria-haspopup=menu]")?.focus(); }, []);
  useOutside(open, close, root);

  useLayoutEffect(() => { if (open) list.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus(); }, [open]);

  const onKey = (e: KeyboardEvent) => {
    const els = [...(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); els[(i + 1) % els.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); els[(i - 1 + els.length) % els.length]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); els[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); els.at(-1)?.focus(); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") close();
  };

  const t = Children.only(trigger);
  return (
    <div ref={root} className="relative">
      {isValidElement(t) &&
        cloneElement(t, {
          "aria-haspopup": "menu",
          "aria-expanded": open,
          "aria-controls": open ? id : undefined,
          onClick: () => setOpen((o) => !o),
          onKeyDown: (e: KeyboardEvent) => { if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); } },
        })}
      {open && (
        <div
          ref={list}
          id={id}
          role="menu"
          aria-label={label}
          onKeyDown={onKey}
          className={`absolute z-50 mt-2 min-w-56 rounded-lg border border-line bg-surface p-1.5 shadow-overlay animate-pop-in ${align === "end" ? "right-0" : "left-0"}`}
        >
          {items.map((it) => {
            const cls = `flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-label font-medium outline-offset-[-2px] hover:bg-subtle focus:bg-subtle ${it.tone === "danger" ? "text-danger" : "text-ink"}`;
            return "to" in it ? (
              <Link key={it.label} role="menuitem" tabIndex={-1} to={it.to} className={cls} onClick={() => close()}>
                {it.icon}{it.label}
              </Link>
            ) : (
              <button key={it.label} role="menuitem" tabIndex={-1} type="button" className={cls} onClick={() => { close(true); it.onSelect(); }}>
                {it.icon}{it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Non-modal popover for small details (event detail on desktop calendar, filters). */
export function Popover({ trigger, children, label, align = "start", widthClass = "w-72" }: {
  trigger: (props: { "aria-expanded": boolean; "aria-controls": string; onClick: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  label: string;
  align?: "start" | "end";
  widthClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);
  useOutside(open, () => setOpen(false), root);
  useLayoutEffect(() => { if (open) panel.current?.focus(); }, [open]);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) { wasOpen.current = true; return; }
    if (wasOpen.current) {
      wasOpen.current = false;
      root.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
    }
  }, [open]);
  return (
    <div ref={root} className="relative">
      {trigger({ "aria-expanded": open, "aria-controls": id, onClick: () => setOpen((o) => !o) })}
      {open && (
        <div
          ref={panel}
          id={id}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className={`absolute z-50 mt-2 ${widthClass} max-w-[calc(100vw-32px)] rounded-lg border border-line bg-surface p-4 shadow-overlay animate-pop-in ${align === "end" ? "right-0" : "left-0"}`}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}
