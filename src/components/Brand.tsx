import { Link } from "@/lib/router";
import Image from "next/image";

/** CampusOS logo mark for compact UI placements. */
export function BrandMark({ className = "size-9" }: { className?: string }) {
  return <Image src="/logo-mark.webp" alt="" aria-hidden="true" className={className} width={1024} height={1024} />;
}

export function Brand({ to = "/", tone = "ink", compact }: { to?: string; tone?: "ink" | "white"; compact?: boolean }) {
  return (
    <Link to={to} className={`inline-flex min-h-11 items-center gap-2.5 rounded-md ${tone === "white" ? "text-white" : "text-ink"}`} aria-label="CampusOS, beranda">
      <BrandMark />
      {!compact && <span className="text-[18px] font-extrabold tracking-[-0.01em]">CampusOS</span>}
    </Link>
  );
}
