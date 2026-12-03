"use client";
/**
 * Small adapter so the screens keep the React Router-style API they were written with
 * (Link `to`, NavLink, useNavigate, useSearchParams setter, Outlet) while Next.js App Router
 * does the actual routing. Nothing here talks to a server.
 */
import NextLink from "next/link";
import { useParams as useNextParams, usePathname, useRouter, useSearchParams as useNextSearchParams } from "next/navigation";
import { createContext, forwardRef, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type ComponentType, type ReactNode } from "react";

export type Params = Record<string, string | undefined>;

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { to: string; replace?: boolean };

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, replace, ...rest }, ref) {
  return <NextLink ref={ref} href={to} replace={replace} {...rest} />;
});

type NavLinkProps = Omit<LinkProps, "className" | "children"> & {
  className?: string | ((s: { isActive: boolean }) => string);
  children?: ReactNode | ((s: { isActive: boolean }) => ReactNode);
  end?: boolean;
};

export function NavLink({ to, className, children, end, ...rest }: NavLinkProps) {
  const pathname = usePathname();
  const path = to.split(/[?#]/)[0];
  const isActive = end || path === "/" ? pathname === path : pathname === path || pathname.startsWith(path + "/");
  return (
    <Link to={to} aria-current={isActive ? "page" : undefined} className={typeof className === "function" ? className({ isActive }) : className} {...rest}>
      {typeof children === "function" ? children({ isActive }) : children}
    </Link>
  );
}

export function useNavigate() {
  const router = useRouter();
  return (to: string | number, opts?: { replace?: boolean }) => {
    if (typeof to === "number") return router.back();
    if (opts?.replace) router.replace(to);
    else router.push(to);
  };
}

export function Navigate({ to, replace }: { to: string; replace?: boolean }) {
  const navigate = useNavigate();
  useEffect(() => { navigate(to, { replace }); }, [to]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function useHash() {
  const [hash, setHash] = useState(() => location.hash);
  const pathname = usePathname();
  useEffect(() => {
    setHash(location.hash);
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, [pathname]);
  return hash;
}

export function useLocation() {
  const pathname = usePathname();
  const search = useNextSearchParams().toString();
  const hash = useHash();
  // "default" mirrors React Router: the first page of the session has nothing to go back to.
  return { pathname, search: search ? `?${search}` : "", hash, key: history.length > 1 ? "nav" : "default" };
}

export function useParams<T extends Params = Params>() {
  return useNextParams() as unknown as T;
}

type SetParams = (next: URLSearchParams | ((p: URLSearchParams) => URLSearchParams), opts?: { replace?: boolean }) => void;

/** Returns a mutable copy, like React Router, so screens can `params.delete(...)` then set it. */
export function useSearchParams(): [URLSearchParams, SetParams] {
  const raw = useNextSearchParams().toString();
  const pathname = usePathname();
  const router = useRouter();
  const params = useMemo(() => new URLSearchParams(raw), [raw]);
  const set: SetParams = (next, opts) => {
    const p = typeof next === "function" ? next(new URLSearchParams(raw)) : next;
    const qs = p.toString();
    const url = `${pathname}${qs ? `?${qs}` : ""}`;
    if (opts?.replace) router.replace(url, { scroll: false });
    else router.push(url, { scroll: false });
  };
  return [params, set];
}

/** Layouts render <Outlet />; Next.js layouts pass their `children` in through this context. */
const OutletCtx = createContext<ReactNode>(null);
export const Outlet = () => <>{useContext(OutletCtx)}</>;
export function Shell({ layout: Layout, children }: { layout: ComponentType; children: ReactNode }) {
  return <OutletCtx.Provider value={children}><Layout /></OutletCtx.Provider>;
}
