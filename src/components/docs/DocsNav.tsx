// Docs category sidebar (WIREFRAME P02/P03): sticky column on ≥1024 (≥768 on the article), drawer button below.
import { useState } from "react";
import { Link, useLocation } from "@/lib/router";
import { CircleCheck, CircleDashed, FlaskConical, PanelLeft } from "lucide-react";
import { docCategories, docs, type DocArticle } from "../../lib/docs";
import { Dialog } from "../ui/overlay";
import { Button } from "../ui/Button";
import { Badge } from "../ui/display";

export const categoryId = (c: string) => "kategori-" + c.toLowerCase().replace(/\s+/g, "-");

/** Status is icon + text (never colour alone). */
export function DocStatus({ status }: { status: DocArticle["status"] }) {
  if (status === "Tersedia di prototipe") return <Badge tone="success" icon={<CircleCheck aria-hidden className="size-3.5" />}>{status}</Badge>;
  if (status === "Simulasi") return <Badge tone="info" icon={<FlaskConical aria-hidden className="size-3.5" />}>{status}</Badge>;
  return <Badge tone="neutral" icon={<CircleDashed aria-hidden className="size-3.5" />}>{status}</Badge>;
}

function NavList() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Navigasi dokumentasi">
      <Link to="/docs" aria-current={pathname === "/docs" ? "page" : undefined}
        className={`mb-3 flex min-h-11 items-center rounded-md px-3 text-label font-semibold hover:bg-subtle ${pathname === "/docs" ? "bg-green-soft text-primary" : "text-ink"}`}>
        Semua panduan
      </Link>
      {docCategories.map((c) => (
        <div key={c} className="mb-4">
          <h2 className="px-3 pb-1 text-caption font-bold tracking-wide text-muted uppercase">{c}</h2>
          <ul>
            {docs.filter((d) => d.category === c).map((d) => {
              const on = pathname === `/docs/${d.slug}`;
              return (
                <li key={d.slug}>
                  <Link to={`/docs/${d.slug}`} aria-current={on ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-md border-l-[3px] px-3 py-2 text-label hover:bg-subtle ${on ? "border-primary bg-green-soft font-semibold text-primary" : "border-transparent text-ink"}`}>
                    {d.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** `from` is the breakpoint where the inline column replaces the drawer button. */
export function DocsSidebar({ from = "lg" }: { from?: "md" | "lg" }) {
  const cls = from === "md" ? "hidden md:block" : "hidden lg:block";
  return (
    <aside className={`${cls} sticky top-20 max-h-[calc(100dvh-96px)] w-[256px] shrink-0 self-start overflow-y-auto pr-2`}>
      <NavList />
    </aside>
  );
}

export function DocsNavButton({ from = "lg" }: { from?: "md" | "lg" }) {
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const { pathname } = useLocation();
  const open = openForPath === pathname;
  return (
    <div className={from === "md" ? "md:hidden" : "lg:hidden"}>
      <Button variant="secondary" icon={<PanelLeft aria-hidden className="size-5" />} onClick={() => setOpenForPath(pathname)} aria-expanded={open}>
        Daftar panduan
      </Button>
      <Dialog open={open} onClose={() => setOpenForPath(null)} variant="drawer" title="Daftar panduan">
        <NavList />
      </Dialog>
    </div>
  );
}
