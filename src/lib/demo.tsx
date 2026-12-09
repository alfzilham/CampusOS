// Demo runtime: simulated session, role, network, PWA and page-state switches (WORKFLOW §7: "toggle state
// simulasi dalam preview tester"). Only non-sensitive demo flags are persisted in localStorage.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "@/lib/router";
import { users, type Role, type User } from "./fixtures";
import { PWA_UPDATE_EVENT } from "./pwa-update";

export type ViewState = "normal" | "loading" | "empty" | "error" | "stale";
export type InstallState = "browser" | "installable" | "ios" | "standalone" | "unsupported";

interface Toast { id: number; text: string; tone: "info" | "success" | "error" }

interface Demo {
  user: User | null;
  demoMode: boolean;
  authReady: boolean;
  signIn: (role: Role, profile?: { id: string; name: string; email: string; username: string | null }) => void;
  signOut: () => void;
  setRole: (role: Role) => void;
  online: boolean;
  setOnline: (v: boolean) => void;
  updateAvailable: boolean;
  setUpdateAvailable: (v: boolean) => void;
  install: InstallState;
  setInstall: (v: InstallState) => void;
  /** Global page-state override from the demo panel; pages read it through useViewState(). */
  viewState: ViewState;
  setViewState: (v: ViewState) => void;
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
  lastSync: Date;
  markSynced: () => void;
}

const Ctx = createContext<Demo | null>(null);
const demoMode = process.env.NEXT_PUBLIC_CAMPUSOS_DEMO_MODE === "true";

const read = <T,>(k: string, fallback: T): T => {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
};
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: demo still works */ } };

function detectInstall(): InstallState {
  if (typeof window === "undefined") return "browser";
  const nav = navigator as Navigator & { standalone?: boolean };
  if (matchMedia("(display-mode: standalone)").matches || nav.standalone) return "standalone";
  if (/iPhone|iPad/.test(navigator.userAgent)) return "ios";
  return "browser";
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role | null>(() => demoMode ? read<Role | null>("cos.session", null) : null);
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(demoMode);
  const [online, setOnlineState] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [install, setInstall] = useState<InstallState>(detectInstall);
  const [viewState, setViewState] = useState<ViewState>("normal");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lastSync, setLastSync] = useState(() => new Date("2026-11-30T09:12:00+07:00"));
  const seq = useRef(0);

  useEffect(() => {
    const on = () => setOnlineState(true), off = () => setOnlineState(false);
    addEventListener("online", on); addEventListener("offline", off);
    const bip = (e: Event) => { if (demoMode) e.preventDefault(); setInstall("installable"); };
    addEventListener("beforeinstallprompt", bip);
    return () => { removeEventListener("online", on); removeEventListener("offline", off); removeEventListener("beforeinstallprompt", bip); };
  }, []);

  useEffect(() => {
    if (demoMode) return;
    const onUpdate = () => setUpdateAvailable(true);
    window.addEventListener(PWA_UPDATE_EVENT, onUpdate);
    return () => window.removeEventListener(PWA_UPDATE_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    if (demoMode) return;
    let active = true;
    fetch("/api/v1/me", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => response.ok ? response.json() : null)
      .then((result) => {
        const profile = result?.data;
        if (active && (profile?.role === "lecturer" || profile?.role === "admin") && location.pathname.startsWith("/app")) { location.replace("/staff"); return; }
        if (!active || !profile || (profile.role !== "student" && profile.role !== "assistant")) return;
        const mappedRole: Role = profile.role === "assistant" ? "student-assistant" : "student";
        const initials = String(profile.name ?? "").trim().split(/\s+/).slice(0, 2).map((part: string) => part[0] ?? "").join("").toUpperCase();
        setRoleState(mappedRole);
        setProfileUser({
          id: profile.id,
          displayName: profile.name,
          initials: initials || "CO",
          idLabel: profile.username ? `NIM ${profile.username}` : "",
          programme: "",
          email: profile.email,
          role: mappedRole,
        });
      })
      .catch(() => { /* an unauthenticated UI remains on the public routes */ })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  const toast = useCallback((text: string, tone: Toast["tone"] = "info") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-1), { id, text, tone }]); // max 2 visible (DESIGN §4)
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const value = useMemo<Demo>(() => ({
    user: profileUser ?? (role ? users[role] : null),
    demoMode,
    authReady,
    signIn: (r, profile) => {
      setRoleState(r);
      setProfileUser(profile ? {
        id: profile.id,
        displayName: profile.name,
        initials: profile.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "CO",
        idLabel: profile.username ? `NIM ${profile.username}` : "",
        programme: "",
        email: profile.email,
        role: r,
      } : null);
      if (demoMode) write("cos.session", r);
    },
    signOut: () => {
      setRoleState(null);
      setProfileUser(null);
      try { if (demoMode) localStorage.removeItem("cos.session"); sessionStorage.clear(); } catch { /* ignore */ }
    },
    setRole: (r) => { if (demoMode) { setRoleState(r); setProfileUser(null); write("cos.session", r); } },
    online,
    setOnline: (v) => { setOnlineState(v); if (v) setLastSync(new Date("2026-11-30T09:20:00+07:00")); },
    updateAvailable, setUpdateAvailable,
    install, setInstall,
    viewState, setViewState,
    toasts, toast, dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    lastSync, markSynced: () => setLastSync(new Date("2026-11-30T09:20:00+07:00")),
  }), [role, profileUser, authReady, online, updateAvailable, install, viewState, toasts, toast, lastSync]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDemo() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDemo outside DemoProvider");
  return v;
}

/**
 * Page state for demoing loading/empty/error/stale. `?state=empty` in the URL wins over the demo panel,
 * so a state can be deep-linked for review. Offline is reported separately via useDemo().online.
 */
export function useViewState(): ViewState {
  const [params] = useSearchParams();
  const { viewState } = useDemo();
  const q = params.get("state");
  return q === "loading" || q === "empty" || q === "error" || q === "stale" ? q : viewState;
}

/** Simulates a mock request: resolves after `ms`, or rejects when offline or when `fail` is true. */
export function useMockAction() {
  const { online } = useDemo();
  return useCallback(
    <T,>(result: T, { ms = 900, fail = false }: { ms?: number; fail?: boolean } = {}) =>
      new Promise<T>((resolve, reject) => {
        if (!online) return reject(new Error("offline"));
        setTimeout(() => (fail ? reject(new Error("failed")) : resolve(result)), ms);
      }),
    [online],
  );
}

/** Persisted non-sensitive UI preference (e.g. sidebar collapsed). */
export function usePref<T>(key: string, fallback: T) {
  const [v, setV] = useState<T>(() => read(key, fallback));
  return [v, (n: T) => { setV(n); write(key, n); }] as const;
}
