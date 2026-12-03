"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { matchRoute } from "./routes";

/**
 * Header auto-collapse (DESIGN §5): hide after scrolling down past 80px with a stable ~12px direction change;
 * show on scroll up, at top, or while focus/menus are inside the header.
 */
export function useAutoHide(ref: React.RefObject<HTMLElement | null>) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    last.current = scrollY;
    const onScroll = () => {
      const y = scrollY, dy = y - last.current;
      if (Math.abs(dy) < 12) return;
      const busy = ref.current?.contains(document.activeElement) || ref.current?.querySelector("[aria-expanded=true]");
      setHidden(dy > 0 && y > 80 && !busy);
      last.current = y;
    };
    const onFocus = () => setHidden(false);
    addEventListener("scroll", onScroll, { passive: true });
    const el = ref.current;
    el?.addEventListener("focusin", onFocus);
    return () => { removeEventListener("scroll", onScroll); el?.removeEventListener("focusin", onFocus); };
  }, [ref]);
  return hidden;
}

/** Title/parent of the current route (see routes.ts). */
export function useRouteMeta() {
  return matchRoute(usePathname());
}

/** Sets document.title per page (WCAG 2.4.2). */
export function useDocumentTitle(title: string) {
  useEffect(() => { document.title = `${title} · CampusOS (prototipe)`; }, [title]);
}

export function useMedia(q: string) {
  const [m, setM] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}
