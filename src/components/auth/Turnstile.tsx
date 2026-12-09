"use client";
import { useEffect, useRef } from "react";

interface TurnstileApi {
  render(el: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "expired-callback": () => void; "error-callback": () => void; theme?: string }): string;
  remove(id: string): void;
}

declare global { interface Window { turnstile?: TurnstileApi } }

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | undefined;

function loadScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { scriptPromise = undefined; reject(new Error("Turnstile failed to load")); };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/** Cloudflare Turnstile widget. Renders nothing when no site key is configured (bot protection off). */
export function Turnstile({ siteKey, onToken, resetKey }: { siteKey: string | null; onToken: (token: string) => void; resetKey?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  useEffect(() => { callback.current = onToken; });

  useEffect(() => {
    if (!siteKey || !host.current) return;
    let widget: string | undefined;
    let cancelled = false;
    callback.current("");
    loadScript().then(() => {
      if (cancelled || !host.current || !window.turnstile) return;
      widget = window.turnstile.render(host.current, {
        sitekey: siteKey,
        callback: (token) => callback.current(token),
        "expired-callback": () => callback.current(""),
        "error-callback": () => callback.current(""),
      });
    }).catch(() => callback.current(""));
    return () => { cancelled = true; if (widget) window.turnstile?.remove(widget); };
  }, [siteKey, resetKey]);

  if (!siteKey) return null;
  return <div ref={host} aria-label="Verifikasi keamanan" className="min-h-[65px]" />;
}
