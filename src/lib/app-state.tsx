// App runtime state: signed-in user, connectivity, PWA install/update state and toasts.
// Only non-sensitive UI preferences are persisted in localStorage.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Role, User } from "./types";
import { PWA_UPDATE_EVENT } from "./pwa-update";

export type InstallState = "browser" | "installable" | "ios" | "standalone" | "unsupported";

interface Toast { id: number; text: string; tone: "info" | "success" | "error" }

interface AppState {
  user: User | null;
  authReady: boolean;
  signIn: (role: Role, profile: { id: string; name: string; email: string; username: string | null }) => void;
  signOut: () => void;
  online: boolean;
  updateAvailable: boolean;
  setUpdateAvailable: (v: boolean) => void;
  install: InstallState;
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
}

const Ctx = createContext<AppState | null>(null);

const read = <T,>(k: string, fallback: T): T => {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: preferences stay in memory */ } };

function detectInstall(): InstallState {
  if (typeof window === "undefined") return "browser";
  const nav = navigator as Navigator & { standalone?: boolean };
  if (matchMedia("(display-mode: standalone)").matches || nav.standalone) return "standalone";
  if (/iPhone|iPad/.test(navigator.userAgent)) return "ios";
  return "browser";
}

function toUser(role: Role, profile: { id: string; name: string; email: string; username: string | null }): User {
  const initials = String(profile.name ?? "").trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
  return { id: profile.id, displayName: profile.name, initials: initials || "CO", idLabel: profile.username ? `NIM ${profile.username}` : "", programme: "", email: profile.email, role };
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [install, setInstall] = useState<InstallState>(detectInstall);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    const bip = () => setInstall("installable");
    addEventListener("online", on); addEventListener("offline", off); addEventListener("beforeinstallprompt", bip);
    return () => { removeEventListener("online", on); removeEventListener("offline", off); removeEventListener("beforeinstallprompt", bip); };
  }, []);

  useEffect(() => {
    const onUpdate = () => setUpdateAvailable(true);
    window.addEventListener(PWA_UPDATE_EVENT, onUpdate);
    return () => window.removeEventListener(PWA_UPDATE_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/me", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((result) => {
        const profile = result?.data;
        if (active && (profile?.role === "lecturer" || profile?.role === "admin") && location.pathname.startsWith("/app")) { location.replace("/staff"); return; }
        if (!active || !profile || (profile.role !== "student" && profile.role !== "assistant")) return;
        setUser(toUser(profile.role === "assistant" ? "student-assistant" : "student", profile));
      })
      .catch(() => { /* an unauthenticated UI remains on the public routes */ })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  const toast = useCallback((text: string, tone: Toast["tone"] = "info") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-1), { id, text, tone }]); // at most two visible
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const value = useMemo<AppState>(() => ({
    user,
    authReady,
    signIn: (role, profile) => setUser(toUser(role, profile)),
    signOut: () => {
      setUser(null);
      try { sessionStorage.clear(); } catch { /* ignore */ }
    },
    online,
    updateAvailable, setUpdateAvailable,
    install,
    toasts, toast, dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
  }), [user, authReady, online, updateAvailable, install, toasts, toast]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppState outside AppStateProvider");
  return v;
}

/** Persisted non-sensitive UI preference (e.g. sidebar collapsed). */
export function usePref<T>(key: string, fallback: T) {
  const [v, setV] = useState<T>(() => read(key, fallback));
  return [v, (n: T) => { setV(n); write(key, n); }] as const;
}
