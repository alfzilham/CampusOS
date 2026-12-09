"use client";
import { useEffect, useState } from "react";

export interface PublicConfig {
  signupEnabled: boolean;
  turnstileSiteKey: string | null;
  allowedEmailDomains: string[];
}

let cached: Promise<PublicConfig | null> | undefined;

function load(): Promise<PublicConfig | null> {
  cached ??= fetch("/api/v1/public-config", { credentials: "same-origin", cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .then((payload) => (payload?.data as PublicConfig | undefined) ?? null)
    .catch(() => null);
  return cached;
}

/** `undefined` while loading, `null` if the config could not be read. */
export function usePublicConfig(): PublicConfig | null | undefined {
  const [config, setConfig] = useState<PublicConfig | null | undefined>(undefined);
  useEffect(() => { let live = true; void load().then((value) => { if (live) setConfig(value); }); return () => { live = false; }; }, []);
  return config;
}
