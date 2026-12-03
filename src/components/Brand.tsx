import { Link } from "@/lib/router";

/** Working-name wordmark. Not an official campus logo (PROMPT header). */
export function BrandMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden className={className}>
      <rect width="512" height="512" rx="112" fill="#103C2D" />
      <path d="M140 176h232v196a20 20 0 0 1-20 20H160a20 20 0 0 1-20-20z" fill="#F7F8F4" />
      <rect x="140" y="140" width="232" height="72" rx="20" fill="#F5C84C" />
      <rect x="186" y="112" width="24" height="64" rx="12" fill="#F7F8F4" />
      <rect x="302" y="112" width="24" height="64" rx="12" fill="#F7F8F4" />
      <path d="M196 300l40 40 84-88" fill="none" stroke="#1B5E43" strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ to = "/", tone = "ink", compact }: { to?: string; tone?: "ink" | "white"; compact?: boolean }) {
  return (
    <Link to={to} className={`inline-flex min-h-11 items-center gap-2.5 rounded-md ${tone === "white" ? "text-white" : "text-ink"}`} aria-label="CampusOS, beranda">
      <BrandMark />
      {!compact && <span className="text-[18px] font-extrabold tracking-[-0.01em]">CampusOS</span>}
    </Link>
  );
}
