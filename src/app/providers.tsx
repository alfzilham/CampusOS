"use client";
import { use, useEffect, type ReactNode } from "react";
import { browser } from "react-dom";
import { DemoProvider } from "@/lib/demo";
import { PWA_UPDATE_EVENT } from "@/lib/pwa-update";

/**
 * The prototype keeps its demo session, role and preferences in localStorage and reads the
 * screen size with matchMedia, so it renders in the browser only (no server HTML to mismatch).
 */
export function Providers({ children }: { children: ReactNode }) {
  use(browser("Demo state lives in localStorage."));
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    const workerUrl = `/sw.js?build=${encodeURIComponent(process.env.NEXT_PUBLIC_BUILD_ID ?? "dev")}`;
    navigator.serviceWorker.register(workerUrl).then((registration) => {
      const reportWaiting = () => {
        if (registration.waiting && navigator.serviceWorker.controller)
          window.dispatchEvent(new Event(PWA_UPDATE_EVENT));
      };
      reportWaiting();
      registration.addEventListener("updatefound", () => {
        registration.installing?.addEventListener("statechange", reportWaiting);
      });
    }).catch(() => { /* the app remains usable without offline support */ });
  }, []);
  return <DemoProvider>{children}</DemoProvider>;
}
