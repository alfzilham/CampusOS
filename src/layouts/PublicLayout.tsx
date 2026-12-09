// Public shell (WIREFRAME §2): sticky header that auto-collapses, mobile menu sheet, footer.
// Lenis smooth scroll only here, only on desktop fine pointers, never with reduced motion (DESIGN §5).
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "@/lib/router";
import Lenis from "lenis";
import { ExternalLink, Menu as MenuIcon } from "lucide-react";
import { Brand } from "../components/Brand";
import { ButtonLink, IconButton } from "../components/ui/Button";
import { Dialog } from "../components/ui/overlay";
import { Toasts } from "../components/ui/display";
import { DemoPanel, DemoPanelButton } from "../components/DemoPanel";
import { useDemo } from "../lib/demo";
import { useAutoHide } from "../lib/hooks";
import { socialLinks } from "../lib/fixtures";

const links = [
  { to: "/#fitur", label: "Fitur" },
  { to: "/#cara-kerja", label: "Cara kerja" },
  { to: "/docs", label: "Dokumentasi" },
  { to: "/changelog", label: "Changelog" },
];

function useLenis() {
  const { pathname, hash } = useLocation();
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    const ok = matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!ok) return;
    const l = new Lenis({ anchors: { offset: -80 }, prevent: (node) => !!node.closest("dialog, [role=listbox], [role=menu], .overflow-y-auto, .overflow-x-auto") });
    lenis.current = l;
    let raf = requestAnimationFrame(function loop(t) { l.raf(t); raf = requestAnimationFrame(loop); });
    return () => { cancelAnimationFrame(raf); l.destroy(); lenis.current = null; };
  }, []);
  // Route change: jump to top, or to the hash target, without animation.
  useEffect(() => {
    const el = hash ? document.getElementById(hash.slice(1)) : null;
    if (el) { el.scrollIntoView(); el.focus?.({ preventScroll: true }); }
    else scrollTo({ top: 0 });
  }, [pathname, hash]);
}

export function PublicLayout() {
  const { user } = useDemo();
  const [menuForPath, setMenuForPath] = useState<string | null>(null);
  const header = useRef<HTMLElement>(null);
  const hidden = useAutoHide(header);
  const { pathname } = useLocation();
  const menu = menuForPath === pathname;
  useLenis();

  const cta = user ? { to: "/app", label: "Buka aplikasi" } : { to: "/login", label: "Masuk" };

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="skip-link">Lewati ke konten utama</a>
      <header ref={header} className={`safe-top sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-[6px] transition-transform duration-[220ms] ease-out ${hidden && !menu ? "-translate-y-full" : ""}`}>
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-4 md:px-6">
          <Brand />
          <nav aria-label="Navigasi situs" className="ml-6 hidden flex-1 lg:block">
            <ul className="flex gap-1">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} className={({ isActive }) => `inline-flex min-h-11 items-center rounded-md px-3 text-label font-semibold hover:bg-subtle ${isActive && !l.to.includes("#") ? "text-primary" : "text-ink"}`}>
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:block"><ButtonLink to={cta.to}>{cta.label}</ButtonLink></span>
            <IconButton label="Buka menu" className="lg:hidden" aria-expanded={menu} onClick={() => setMenuForPath(pathname)}><MenuIcon aria-hidden className="size-6" /></IconButton>
          </div>
        </div>
      </header>
      <Dialog open={menu} onClose={() => setMenuForPath(null)} variant="sheet" title="Menu">
        <nav aria-label="Navigasi situs">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.to}><Link to={l.to} onClick={() => setMenuForPath(null)} className="flex min-h-12 items-center rounded-md px-2 text-body font-semibold hover:bg-subtle">{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        <ButtonLink to={cta.to} size="lg" className="mt-4 w-full" onClick={() => setMenuForPath(null)}>{cta.label}</ButtonLink>
      </Dialog>

      <main id="main" tabIndex={-1} className="flex-1 outline-none"><Outlet /></main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-6">
          <div>
            <Brand />
            <p className="mt-3 max-w-[42ch] text-label text-muted">
              Prototipe independen ruang akademik untuk mahasiswa Universitas Syiah Kuala. Bukan aplikasi resmi kampus, EdLink atau Google Classroom. Semua data adalah data contoh.
            </p>
          </div>
          <nav aria-label="Tautan produk">
            <h2 className="text-label font-bold">Produk</h2>
            <ul className="mt-2 flex flex-col">
              <li><Link to="/docs" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Dokumentasi</Link></li>
              <li><Link to="/changelog" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Changelog</Link></li>
              <li><Link to="/docs/pasang-aplikasi" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Pasang aplikasi</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className="text-label font-bold">Bantuan</h2>
            <ul className="mt-2 flex flex-col">
              <li><Link to="/docs/masalah-umum" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Mengatasi masalah</Link></li>
              <li><Link to="/docs/batasan-integrasi" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Batasan integrasi</Link></li>
              <li><Link to="/login" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Masuk demo</Link></li>
            </ul>
            {/* Social icons only when a verified link exists (none yet). */}
            {socialLinks.length > 0 && (
              <ul className="mt-3 flex gap-1">
                {socialLinks.map((s) => (
                  <li key={s.platform}><a href={s.href} aria-label={s.platform} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-subtle"><ExternalLink aria-hidden className="size-5" /></a></li>
                ))}
              </ul>
            )}
          </div>
          <nav aria-label="Informasi hukum">
            <h2 className="text-label font-bold">Informasi</h2>
            <ul className="mt-2 flex flex-col">
              <li><Link to="/privacy" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Kebijakan privasi</Link></li>
              <li><Link to="/terms" className="inline-flex min-h-11 items-center text-label text-muted hover:text-ink hover:underline">Ketentuan layanan</Link></li>
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line px-4 py-4 text-center text-caption text-muted">
          <span>CampusOS · nama kerja · prototipe desain 2026</span>
          <DemoPanelButton />
        </div>
      </footer>
      <DemoPanel />
      <Toasts />
    </div>
  );
}
