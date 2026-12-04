// Form controls: visible labels, helper/error wired with aria-describedby, 16px inputs (no iOS zoom), 44px targets.
import { useEffect, useId, useMemo, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Check, ChevronDown, Eye, EyeOff, Search, X } from "lucide-react";

const control =
  "w-full rounded-md border border-control bg-surface px-3.5 text-control text-ink placeholder:text-muted/80 transition-colors duration-[120ms] hover:border-ink/60 disabled:bg-subtle disabled:text-muted read-only:bg-subtle aria-invalid:border-danger";

export function Field({ label, hint, error, children, id, optional }: { label: string; hint?: ReactNode; error?: string; children: (a: { id: string; describedBy?: string; invalid: boolean }) => ReactNode; id?: string; optional?: boolean }) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fid} className="text-label font-semibold text-ink">
        {label}{optional && <span className="font-normal text-muted"> (opsional)</span>}
      </label>
      {children({ id: fid, describedBy: [hintId, errId].filter(Boolean).join(" ") || undefined, invalid: !!error })}
      {hint && !error && <p id={hintId} className="text-caption text-muted">{hint}</p>}
      {error && <p id={errId} className="flex items-center gap-1.5 text-caption font-semibold text-danger"><X aria-hidden className="size-3.5" />{error}</p>}
    </div>
  );
}

export function TextInput({ invalid, className = "", ...p }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input aria-invalid={invalid || undefined} className={`${control} h-12 ${className}`} {...p} />;
}

export function TextArea({ invalid, className = "", ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea aria-invalid={invalid || undefined} className={`${control} min-h-24 py-3 ${className}`} {...p} />;
}

export function PasswordInput(p: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  const [shown, setShown] = useState(false);
  const { invalid, ...rest } = p;
  return (
    <div className="relative">
      <input type={shown ? "text" : "password"} aria-invalid={invalid || undefined} className={`${control} h-12 pr-12`} {...rest} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={shown}
        className="absolute top-0.5 right-0.5 inline-flex size-11 items-center justify-center rounded-md text-muted hover:text-ink"
      >
        {shown ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
      </button>
    </div>
  );
}

/** Search with a labelled clear button and 250 ms debounce (DESIGN §5). `label` is required for screen readers. */
export function SearchInput({ label, value, onChange, placeholder, debounce = 250, className = "" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; debounce?: number; className?: string }) {
  const [draft, setDraft] = useState({ source: value, value });
  const v = draft.source === value ? draft.value : value;
  const externallyChanged = draft.source !== value;
  const onChangeRef = useRef(onChange);
  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (externallyChanged) return;
    const t = setTimeout(() => onChangeRef.current(v), debounce);
    return () => clearTimeout(t);
  }, [v, debounce, externallyChanged]);
  return (
    <div role="search" className={`relative ${className}`}>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        value={v}
        placeholder={placeholder ?? label}
        onChange={(e) => setDraft({ source: value, value: e.target.value })}
        onKeyDown={(e) => { if (e.key === "Escape" && v) { e.preventDefault(); setDraft({ source: value, value: "" }); onChangeRef.current(""); } }}
        className={`${control} h-12 pr-12 pl-11 [&::-webkit-search-cancel-button]:hidden`}
      />
      {v && (
        <button type="button" onClick={() => { setDraft({ source: value, value: "" }); onChangeRef.current(""); }} aria-label="Hapus pencarian" className="absolute top-0.5 right-0.5 inline-flex size-11 items-center justify-center rounded-md text-muted hover:text-ink">
          <X aria-hidden className="size-5" />
        </button>
      )}
    </div>
  );
}

export function Switch({ checked, onChange, label, description, disabled, disabledReason }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; disabled?: boolean; disabledReason?: string }) {
  const id = useId();
  return (
    <div className="flex min-h-14 items-center gap-4 py-2">
      <div className="min-w-0 flex-1">
        <span id={`${id}-l`} className="block text-label font-semibold">{label}</span>
        {(description || (disabled && disabledReason)) && (
          <span id={`${id}-d`} className="block text-caption text-muted">{disabled && disabledReason ? disabledReason : description}</span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description || disabledReason ? `${id}-d` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="group relative inline-flex h-11 w-[60px] shrink-0 items-center justify-center disabled:opacity-50"
      >
        <span aria-hidden className={`h-7 w-12 rounded-full border transition-colors duration-[180ms] ${checked ? "border-primary bg-primary" : "border-control bg-subtle"}`} />
        <span aria-hidden className={`absolute top-1/2 left-[9px] size-[22px] -translate-y-1/2 rounded-full bg-white shadow-float transition-transform duration-[180ms] ease-out ${checked ? "translate-x-[20px]" : ""} flex items-center justify-center`}>
          {checked && <Check className="size-3.5 text-primary" strokeWidth={3} />}
        </span>
      </button>
    </div>
  );
}

/** Exclusive choice (DESIGN §4: segmented for exclusive options). Uses radiogroup semantics with arrow keys. */
export function Segmented<T extends string>({ label, value, onChange, options, full }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; full?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!n) return;
    e.preventDefault();
    const j = (i + n + options.length) % options.length;
    onChange(options[j].value);
    refs.current[j]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={`hide-scrollbar flex gap-1 overflow-x-auto rounded-lg bg-subtle p-1 ${full ? "w-full" : "w-fit max-w-full"}`}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(n) => { refs.current[i] = n; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-md px-3.5 text-label whitespace-nowrap transition-colors duration-[120ms] ${full ? "flex-1" : ""} ${
              on ? "bg-surface font-bold text-ink shadow-float" : "font-medium text-muted hover:text-ink"
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={`rounded-full px-1.5 text-caption tabular ${on ? "bg-green-soft text-primary" : "bg-surface/70"}`}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export interface Option { value: string; label: string; hint?: string }

/**
 * Select / combobox (WAI-ARIA combobox with listbox popup). `searchable` adds a filter input inside the popup.
 * Keyboard: Enter/Space/ArrowDown opens, arrows move, Home/End, typeahead, Enter selects, Escape closes.
 */
export function Combobox({ label, value, onChange, options, searchable, placeholder = "Pilih", hideLabel, loading, className = "" }: {
  label: string; value: string | null; onChange: (v: string) => void; options: Option[]; searchable?: boolean; placeholder?: string; hideLabel?: boolean; loading?: boolean; className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [activeOverride, setActiveOverride] = useState<number | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const typed = useRef({ s: "", t: 0 });
  const filtered = useMemo(() => options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())), [options, q]);
  const selectedIndex = Math.max(0, filtered.findIndex((o) => o.value === value));
  const active = activeOverride ?? selectedIndex;
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    (searchable ? input.current : box.current?.querySelector<HTMLElement>("[role=listbox]"))?.focus();
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, searchable]);

  useEffect(() => { box.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);

  const pick = (o: Option) => { onChange(o.value); setOpen(false); setQ(""); setActiveOverride(null); btn.current?.focus(); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActiveOverride((a) => Math.min(filtered.length - 1, (a ?? selectedIndex) + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActiveOverride((a) => Math.max(0, (a ?? selectedIndex) - 1)); }
    else if (e.key === "Home" && !searchable) { e.preventDefault(); setActiveOverride(0); }
    else if (e.key === "End" && !searchable) { e.preventDefault(); setActiveOverride(filtered.length - 1); }
    else if (e.key === "Enter" || (e.key === " " && !searchable)) { e.preventDefault(); if (filtered[active]) pick(filtered[active]); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
    else if (e.key === "Tab") setOpen(false);
    else if (!searchable && e.key.length === 1) {
      const now = Date.now();
      typed.current = { s: (now - typed.current.t < 600 ? typed.current.s : "") + e.key.toLowerCase(), t: now };
      const j = filtered.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.s));
      if (j >= 0) setActiveOverride(j);
    }
  };

  return (
    <div className={`relative flex flex-col gap-1.5 ${className}`}>
      <span id={`${id}-l`} className={hideLabel ? "sr-only" : "text-label font-semibold"}>{label}</span>
      <button
        ref={btn}
        type="button"
        role="combobox"
        aria-labelledby={`${id}-l ${id}-v`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-lb` : undefined}
        aria-busy={loading || undefined}
        onClick={() => { setActiveOverride(null); setOpen((o) => !o); }}
        onKeyDown={(e) => { if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); setActiveOverride(null); setOpen(true); } }}
        className={`${control} flex h-12 items-center justify-between gap-2 text-left`}
      >
        <span id={`${id}-v`} className={`truncate ${selected ? "" : "text-muted"}`}>{selected?.label ?? placeholder}</span>
        <ChevronDown aria-hidden className={`size-5 shrink-0 text-muted transition-transform duration-[180ms] ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div ref={box} className="absolute top-full z-50 mt-1.5 w-full min-w-60 rounded-lg border border-line bg-surface p-1.5 shadow-overlay animate-pop-in">
          {searchable && (
            <div className="relative mb-1.5">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                ref={input}
                role="searchbox"
                aria-label={`Cari ${label.toLowerCase()}`}
                aria-controls={`${id}-lb`}
                aria-activedescendant={filtered[active] ? `${id}-o${active}` : undefined}
                value={q}
                onChange={(e) => { setQ(e.target.value); setActiveOverride(0); }}
                onKeyDown={keys}
                placeholder="Ketik untuk mencari"
                className={`${control} h-11 pl-9`}
              />
            </div>
          )}
          <ul
            id={`${id}-lb`}
            role="listbox"
            aria-labelledby={`${id}-l`}
            tabIndex={searchable ? -1 : 0}
            aria-activedescendant={!searchable && filtered[active] ? `${id}-o${active}` : undefined}
            onKeyDown={searchable ? undefined : keys}
            className="max-h-64 overflow-y-auto overscroll-contain outline-none"
          >
            {filtered.length === 0 && <li className="px-3 py-3 text-label text-muted" role="presentation">Tidak ada hasil untuk “{q}”.</li>}
            {filtered.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-o${i}`}
                data-i={i}
                role="option"
                aria-selected={o.value === value}
                onPointerMove={() => setActiveOverride(i)}
                onClick={() => pick(o)}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-label ${i === active ? "bg-subtle" : ""} ${o.value === value ? "font-bold text-primary" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{o.label}</span>
                  {o.hint && <span className="block text-caption font-normal text-muted">{o.hint}</span>}
                </span>
                {o.value === value && <Check aria-hidden className="size-4" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Checkbox({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  const id = useId();
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-primary" />
      <span>
        <span className="block text-label font-semibold">{label}</span>
        {description && <span className="block text-caption text-muted">{description}</span>}
      </span>
    </label>
  );
}
