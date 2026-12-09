// App shell (WIREFRAME §1, RESPONSIVE §2): mobile header + 5-tab bottom nav; tablet 72px rail + drawer;
// desktop sidebar 256 ↔ 72 (collapse persisted). One main scroller, native scrolling only (no Lenis in the app).
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from "@/lib/router";
import { ArrowLeft, Bell, ChevronDown, Download, FlaskConical, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, RefreshCw, Search, Settings, UserRound, WifiOff } from "lucide-react";
import { useDemo, usePref } from "../lib/demo";
import { activateWaitingServiceWorker } from "../lib/pwa-update";
import { authClient } from "../lib/auth-client";
import { groups, isActive, tabFor, tabs, type NavGroup } from "../lib/nav";
import { notifications } from "../lib/fixtures";
import { notificationsChangedEvent } from "../lib/notification-events";
import { useAutoHide, useDocumentTitle, useRouteMeta } from "../lib/hooks";
import { Brand, BrandMark } from "../components/Brand";
import { Button, IconButton } from "../components/ui/Button";
import { Dialog, Menu, Tooltip } from "../components/ui/overlay";
import { Avatar, Breadcrumb, Toasts } from "../components/ui/display";
import { GlobalSearch } from "../components/GlobalSearch";
import { DemoPanel, openDemoPanel } from "../components/DemoPanel";

export function RequireAuth() {
  const { user, authReady } = useDemo();
  const loc = useLocation();
  if (!authReady) return <main className="grid min-h-dvh place-items-center" role="status">Memeriksa sesi…</main>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return <AppLayout />;
}

function useUnread(pathname: string, demoMode: boolean) {
  const [unread, setUnread] = useState(() => demoMode ? notifications.filter((notification) => !notification.read).length : 0);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (demoMode) {
        setUnread(notifications.filter((notification) => !notification.read).length);
        return;
      }
      try {
        const response = await fetch("/api/v1/notifications?unreadOnly=true&limit=1", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Unable to read notification count");
        const payload: unknown = await response.json();
        const result = payload as { meta?: { pagination?: { total?: unknown } } };
        const count = result.meta?.pagination?.total;
        if (active) setUnread(typeof count === "number" && Number.isInteger(count) && count >= 0 ? count : 0);
      } catch {
        if (active) setUnread(0);
      }
    };
    if (!demoMode) void refresh();
    window.addEventListener(notificationsChangedEvent, refresh);
    return () => {
      active = false;
      window.removeEventListener(notificationsChangedEvent, refresh);
    };
  }, [demoMode, pathname]);

  return unread;
}

function SignOutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signOut, toast, demoMode } = useDemo();
  const nav = useNavigate();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title="Keluar dari CampusOS?"
      description={demoMode ? "Sesi demo dan draf yang belum dikirim di perangkat ini akan dihapus." : "Sesi akun ini akan diakhiri."}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Batal</Button>
        <Button variant="destructive" onClick={async () => {
          if (!demoMode) await authClient.signOut();
          signOut();
          onClose();
          nav("/login", { replace: true });
          toast(demoMode ? "Anda sudah keluar dari sesi demo." : "Anda sudah keluar dari CampusOS.");
        }}>Keluar</Button>
      </>}
    />
  );
}

function AccountMenu({ onSignOut }: { onSignOut: () => void }) {
  const { user, demoMode } = useDemo();
  if (!user) return null;
  return (
    <Menu
      label="Menu akun"
      trigger={
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-md px-1.5 hover:bg-subtle">
          <span className="sr-only">Menu akun, {user.displayName}</span>
          <Avatar initials={user.initials} size="sm" />
          <ChevronDown aria-hidden className="hidden size-4 text-muted lg:block" />
        </button>
      }
      items={[
        { label: "Profil", to: "/app/profil", icon: <UserRound aria-hidden className="size-5" /> },
        { label: "Pengaturan", to: "/app/pengaturan", icon: <Settings aria-hidden className="size-5" /> },
        ...(demoMode ? [{ label: "Panel demo prototipe", onSelect: openDemoPanel, icon: <FlaskConical aria-hidden className="size-5" /> }] : []),
        { label: "Keluar", onSelect: onSignOut, tone: "danger", icon: <LogOut aria-hidden className="size-5" /> },
      ]}
    />
  );
}

function SideGroup({ g, collapsed, path, onNavigate }: { g: NavGroup; collapsed: boolean; path: string; onNavigate?: () => void }) {
  const [open, setOpen] = usePref(`cos.nav.${g.id}`, g.id === "utama" || g.id === "akademik");
  const show = collapsed || open || g.items.some((i) => isActive(i.to, path));
  return (
    <div className="mb-1">
      {!collapsed && (
        <button
          type="button"
          aria-expanded={show}
          onClick={() => setOpen(!show)}
          className="flex min-h-9 w-full items-center justify-between rounded-md px-3 text-caption font-bold text-on-forest-muted hover:text-white"
        >
          {g.label}
          <ChevronDown aria-hidden className={`size-4 transition-transform duration-[180ms] ${show ? "rotate-180" : ""}`} />
        </button>
      )}
      {collapsed && <div aria-hidden className="mx-3 my-2 h-px bg-white/15 first:hidden" />}
      {show && (
        <ul className="flex flex-col gap-0.5" aria-label={collapsed ? g.label : undefined}>
          {g.items.map((it) => {
            const active = isActive(it.to, path);
            const link = (
              <NavLink
                to={it.to}
                end
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? it.label : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-label transition-colors duration-[120ms] ${collapsed ? "w-11 justify-center px-0" : ""} ${
                  active ? "bg-white font-bold text-forest" : "font-medium text-white/90 hover:bg-white/10"
                }`}
              >
                <it.icon aria-hidden className="size-5 shrink-0" strokeWidth={active ? 2.2 : 1.9} />
                {!collapsed && <span className="truncate">{it.label}</span>}
              </NavLink>
            );
            return <li key={it.to}>{collapsed ? <Tooltip label={it.label} side="right">{link}</Tooltip> : link}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

function SideNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { user } = useDemo();
  const { pathname } = useLocation();
  return (
    <nav aria-label="Navigasi aplikasi" className="on-forest flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
      {groups.filter((g) => !g.assistantOnly || user?.role === "student-assistant").map((g) => (
        <SideGroup key={g.id} g={g} collapsed={collapsed} path={pathname} onNavigate={onNavigate} />
      ))}
    </nav>
  );
}

function Banners() {
  const { online, updateAvailable, setUpdateAvailable, toast, demoMode } = useDemo();
  return (
    <>
      {!online && (
        <div role="status" className="flex items-center gap-3 bg-ink px-4 py-2.5 text-label text-white md:px-8">
          <WifiOff aria-hidden className="size-4 shrink-0" />
          <span className="flex-1"><b>Anda sedang offline.</b> {demoMode ? "Data contoh terakhir tetap ditampilkan; tindakan yang perlu koneksi dinonaktifkan." : "Fitur yang memerlukan API akun tidak tersedia sampai koneksi kembali."}</span>
        </div>
      )}
      {updateAvailable && (
        <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-yellow-soft px-4 py-2.5 text-label text-yellow-ink md:px-8">
          <Download aria-hidden className="size-4 shrink-0" />
          <span className="flex-1"><b>Versi baru tersedia.</b> Simpan pekerjaan Anda sebelum memuat ulang.</span>
          <button type="button" onClick={() => setUpdateAvailable(false)} className="min-h-9 rounded-md px-2 font-semibold hover:bg-yellow/30">Nanti</button>
          <button type="button" onClick={async () => {
            setUpdateAvailable(false);
            if (demoMode) { toast("Aplikasi sudah diperbarui (simulasi).", "success"); return; }
            const registration = await navigator.serviceWorker.getRegistration();
            const activated = activateWaitingServiceWorker(registration ?? null, navigator.serviceWorker, () => window.location.reload());
            if (!activated) toast("Pembaruan tidak lagi tersedia. Muat ulang untuk memeriksa lagi.", "info");
          }} className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-forest px-3 font-semibold text-white">
            <RefreshCw aria-hidden className="size-4" />Muat ulang
          </button>
        </div>
      )}
    </>
  );
}

export function AppLayout() {
  const { user, demoMode } = useDemo();
  const loc = useLocation();
  const { pathname } = loc;
  const navigate = useNavigate();
  const { title, parent } = useRouteMeta();
  const [collapsed, setCollapsed] = usePref("cos.sidebar.collapsed", false);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [signOut, setSignOut] = useState(false);
  const header = useRef<HTMLElement>(null);
  const hidden = useAutoHide(header);
  const unread = useUnread(pathname, demoMode);
  const activeTab = tabFor(pathname);
  const isRoot = tabs.some((t) => t.to === pathname) || pathname === "/app/";
  useDocumentTitle(title);

  // New page: move focus to main so screen readers start at the content; scroll to top.
  const main = useRef<HTMLElement>(null);
  const prevPath = useRef(pathname);
  useEffect(() => {
    if (prevPath.current === pathname) return; // first render (and StrictMode re-run): keep skip link first in tab order
    prevPath.current = pathname;
    scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
    setDrawer(false);
  }, [pathname]);

  // Apply the in-app "Kurangi gerakan" preference (stored by Pengaturan) on every navigation.
  useEffect(() => {
    let on = false;
    try { on = JSON.parse(localStorage.getItem("cos.reduceMotion") ?? "false") === true; } catch { /* ignore */ }
    document.documentElement.toggleAttribute("data-reduce-motion", on);
  });

  // Ctrl/⌘+K opens search on desktop.
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(true); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  if (!user) return null;
  const sideW = collapsed ? "lg:w-[72px]" : "lg:w-64";

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="skip-link">Lewati ke konten utama</a>

      {/* Desktop sidebar 256 ↔ 72 */}
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-forest transition-[width] duration-[220ms] ease-out lg:flex ${sideW}`}>
        <div className={`flex h-16 items-center ${collapsed ? "justify-center" : "justify-between px-4"}`}>
          {collapsed ? <Link to="/app" aria-label="CampusOS, beranda" className="rounded-md"><BrandMark /></Link> : <Brand to="/app" tone="white" />}
        </div>
        <SideNav collapsed={collapsed} />
        <div className="on-forest border-t border-white/15 p-3">
          <Tooltip label={collapsed ? "Bentangkan sidebar" : "Ciutkan sidebar"} side="right">
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              aria-expanded={!collapsed}
              aria-label={collapsed ? "Bentangkan sidebar" : "Ciutkan sidebar"}
              className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-label font-medium text-white/90 hover:bg-white/10 ${collapsed ? "w-11 justify-center px-0" : "w-full"}`}
            >
              {collapsed ? <PanelLeftOpen aria-hidden className="size-5" /> : <><PanelLeftClose aria-hidden className="size-5" />Ciutkan</>}
            </button>
          </Tooltip>
        </div>
      </aside>

      {/* Tablet rail (768–1023) */}
      <aside className="on-forest fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col items-center gap-1 bg-forest py-3 md:flex lg:hidden">
        <IconButton label="Buka menu" tone="on-forest" onClick={() => setDrawer(true)} aria-expanded={drawer}><MenuIcon aria-hidden className="size-6" /></IconButton>
        <nav aria-label="Navigasi utama" className="mt-2 flex flex-col gap-1">
          {tabs.map((t) => {
            const on = activeTab === t.to;
            return (
              <Tooltip key={t.to} label={t.label} side="right">
                <Link to={t.to} aria-current={on ? "page" : undefined} className={`flex w-14 flex-col items-center gap-0.5 rounded-lg py-2 text-[11px] font-semibold ${on ? "bg-white text-forest" : "text-white/90 hover:bg-white/10"}`}>
                  <t.icon aria-hidden className="size-[22px]" strokeWidth={on ? 2.2 : 1.9} />{t.label}
                </Link>
              </Tooltip>
            );
          })}
        </nav>
      </aside>
      <Dialog open={drawer} onClose={() => setDrawer(false)} variant="drawer" title="Menu" hideTitle>
        <div className="on-forest -mx-5 -mb-4 flex min-h-full flex-col bg-forest pt-2">
          <div className="px-4 pb-3"><Brand to="/app" tone="white" /></div>
          <SideNav collapsed={false} onNavigate={() => setDrawer(false)} />
        </div>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col md:pl-[72px] lg:pl-0">
        <header
          ref={header}
          className={`safe-top sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur-[6px] transition-transform duration-[220ms] ease-out ${hidden ? "-translate-y-full" : ""}`}
        >
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-4 md:px-6 lg:px-8">
            {/* Mobile/tablet: back on detail pages, brand on roots */}
            {!isRoot && parent ? (
              <IconButton label={`Kembali ke ${parent.label}`} className="-ml-2 lg:hidden" onClick={() => (loc.key !== "default" ? navigate(-1) : navigate(parent.to))}>
                <ArrowLeft aria-hidden className="size-6" />
              </IconButton>
            ) : (
              <span className="md:hidden"><Brand to="/app" compact /></span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-h3 font-bold lg:hidden">{isRoot && pathname !== "/app" ? title : !isRoot ? title : "CampusOS"}</p>
              <div className="hidden lg:block">
                <Breadcrumb items={[{ label: "Beranda", to: "/app" }, ...(parent && parent.to !== "/app" ? [{ label: parent.label, to: parent.to }] : []), ...(pathname === "/app" ? [] : [{ label: title }])]} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSearch(true)}
              className="hidden h-11 w-72 items-center gap-2 rounded-md border border-line bg-surface px-3 text-label text-muted hover:border-control lg:flex"
            >
              <Search aria-hidden className="size-5" />
              <span className="flex-1 text-left">Cari kelas, tugas, panduan</span>
              <kbd className="rounded border border-line px-1.5 text-caption">⌘K</kbd>
            </button>
            <IconButton label="Cari" className="lg:hidden" onClick={() => setSearch(true)}><Search aria-hidden className="size-[22px]" /></IconButton>
            <Link to="/app/notifikasi" aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"} className="relative inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-subtle" aria-current={pathname === "/app/notifikasi" ? "page" : undefined}>
              <Bell aria-hidden className="size-[22px]" />
              {unread > 0 && <span aria-hidden className="absolute top-1.5 right-1.5 min-w-[18px] rounded-full bg-danger px-1 text-center text-[11px] leading-[18px] font-bold text-white">{unread}</span>}
            </Link>
            <AccountMenu onSignOut={() => setSignOut(true)} />
          </div>
          <Banners />
        </header>

        <main
          id="main"
          ref={main}
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-[calc(96px+env(safe-area-inset-bottom))] outline-none md:px-6 md:pt-7 md:pb-12 lg:px-8"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav: exactly five destinations */}
      <nav aria-label="Navigasi utama" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface md:hidden">
        <ul className="grid h-16 grid-cols-5">
          {tabs.map((t) => {
            const on = activeTab === t.to;
            return (
              <li key={t.to}>
                <Link to={t.to} aria-current={on ? "page" : undefined} className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px]">
                  <span className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-[180ms] ${on ? "bg-green-soft text-primary" : "text-muted"}`}>
                    <t.icon aria-hidden className="size-[22px]" strokeWidth={on ? 2.3 : 1.9} />
                  </span>
                  <span className={on ? "font-bold text-ink" : "font-medium text-muted"}>{t.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <GlobalSearch open={search} onClose={() => setSearch(false)} />
      <SignOutDialog open={signOut} onClose={() => setSignOut(false)} />
      <DemoPanel />
      <Toasts />
    </div>
  );
}
