"use client";
import { use, useEffect, type ReactNode } from "react";
import { browser } from "react-dom";
import { DemoProvider } from "@/lib/demo";

/**
 * The prototype keeps its demo session, role and preferences in localStorage and reads the
 * screen size with matchMedia, so it renders in the browser only (no server HTML to mismatch).
 */
export function Providers({ children }: { children: ReactNode }) {
  use(browser("Demo state lives in localStorage."));
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => { /* prototype still works without it */ });
  }, []);
  return <DemoProvider>{children}</DemoProvider>;
}
