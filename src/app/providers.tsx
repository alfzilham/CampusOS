"use client";
import { use, useEffect, type ReactNode } from "react";
import { browser } from "react-dom";
import { AppStateProvider } from "@/lib/app-state";
import { PWA_UPDATE_EVENT } from "@/lib/pwa-update";

/**
 * The app keeps UI preferences in localStorage and reads the screen size with matchMedia,
 * so it renders in the browser only (no server HTML to mismatch).
 */
export function Providers({ children }: { children: ReactNode }) {
  use(browser("App preferences live in localStorage."));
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
  return <AppStateProvider>{children}</AppStateProvider>;
}
