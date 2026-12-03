import { forwardRef, useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "@/lib/router";
import { LoaderCircle } from "lucide-react";
import { Tooltip } from "./overlay";

export type Variant = "primary" | "secondary" | "tertiary" | "destructive" | "on-forest" | "on-forest-outline";
type Size = "md" | "sm" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,transform] duration-[120ms] ease-out active:scale-[.98] disabled:active:scale-100 aria-disabled:active:scale-100";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover disabled:bg-subtle disabled:text-muted aria-disabled:bg-subtle aria-disabled:text-muted",
  secondary: "border border-control bg-surface text-ink hover:bg-subtle disabled:text-muted disabled:border-line aria-disabled:text-muted",
  tertiary: "text-primary hover:bg-green-soft disabled:text-muted",
  destructive: "bg-danger text-white hover:bg-[#8C2329] disabled:bg-subtle disabled:text-muted",
  "on-forest": "bg-yellow text-forest hover:bg-[#F0BC2E]",
  "on-forest-outline": "border border-white/60 text-white hover:bg-white/10",
};
const sizes: Record<Size, string> = {
  sm: "h-10 min-w-10 px-3 text-label", // 40px visual, hit area kept ≥44 by padding in rows
  md: "h-11 min-w-11 px-4 text-label",
  lg: "h-12 min-w-12 px-5 text-[15px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  /** Shown under/next to a disabled button so it is never disabled without a reason (PROMPT §6). */
  disabledReason?: string;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, disabledReason, icon, className = "", children, disabled, type = "button", ...rest },
  ref,
) {
  const reasonId = useId();
  const off = disabled || loading;
  return (
    <span className={disabledReason && off && !loading ? "inline-flex flex-col items-stretch gap-1" : "contents"}>
      <button
        ref={ref}
        type={type}
        disabled={off}
        aria-busy={loading || undefined}
        aria-describedby={disabledReason && off ? reasonId : undefined}
        className={buttonClass(variant, size, className)}
        {...rest}
      >
        {loading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : icon}
        {children}
      </button>
      {disabledReason && off && !loading && (
        <span id={reasonId} className="text-caption text-muted">{disabledReason}</span>
      )}
    </span>
  );
});

export function ButtonLink({ variant = "primary", size = "md", className = "", icon, children, ...rest }: LinkProps & { variant?: Variant; size?: Size; icon?: ReactNode }) {
  return <Link className={buttonClass(variant, size, className)} {...rest}>{icon}{children}</Link>;
}

/** Icon-only button: always has an accessible name and a tooltip showing it. */
export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; tone?: "default" | "on-forest"; badge?: number; tooltip?: boolean }>(
  function IconButton({ label, tone = "default", className = "", children, badge, tooltip = true, type = "button", ...rest }, ref) {
    const btn = (
      <button
        ref={ref}
        type={type}
        aria-label={badge ? `${label}, ${badge} belum dibaca` : label}
        className={`relative inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-colors duration-[120ms] ${
          tone === "on-forest" ? "text-white hover:bg-white/10" : "text-ink hover:bg-subtle"
        } ${className}`}
        {...rest}
      >
        {children}
        {!!badge && (
          <span aria-hidden className="absolute top-1.5 right-1.5 min-w-[18px] rounded-full bg-danger px-1 text-center text-[11px] leading-[18px] font-bold text-white tabular">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </button>
    );
    return tooltip ? <Tooltip label={label}>{btn}</Tooltip> : btn;
  },
);
