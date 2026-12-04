// Obrolan list + compose; on ≥1024px a split view with the selected thread on the right (RESPONSIVE §3).
import { useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { MessageSquarePlus, MessagesSquare, SearchX } from "lucide-react";
import { Avatar, Badge, DemoTag, EmptyState, ErrorState, PageHeader, SkeletonList, SyncNote } from "../ui/display";
import { Button } from "../ui/Button";
import { SearchInput } from "../ui/forms";
import { Dialog } from "../ui/overlay";
import { useDemo, useViewState } from "../../lib/demo";
import { useMedia } from "../../lib/hooks";
import { participants, users } from "../../lib/fixtures";
import { DEMO_NOW, sameDay, shortDate, time } from "../../lib/format";
import { useRetry } from "../more/useRetry";
import { ChatThreadView } from "./ChatThreadView";
import { startConversation, useConversations } from "./store";

export function ChatScreen({ selectedId }: { selectedId?: string }) {
  const desktop = useMedia("(min-width: 1024px)");
  const view = useViewState();
  const retry = useRetry();
  const { markSynced, user, demoMode } = useDemo();
  const all = useConversations();
  const [q, setQ] = useState("");
  const [compose, setCompose] = useState(false);
  const nav = useNavigate();

  if (!demoMode) return <div className="mx-auto max-w-[1280px]"><PageHeader title="Obrolan" description="API pesan belum tersedia untuk akun server." /><EmptyState icon={<MessagesSquare />} title="Obrolan belum tersedia">Percakapan dan kontak contoh hanya ditampilkan dalam mode demo.</EmptyState></div>;

  // Mobile thread route: the thread is the whole page.
  if (selectedId && !desktop) {
    if (view === "loading") return <SkeletonList rows={3} label="Memuat percakapan" />;
    if (view === "error") return <ErrorState title="Percakapan belum dapat dimuat" onRetry={retry} />;
    return <ChatThreadView id={selectedId} mode="page" />;
  }

  const header = (
    <PageHeader
      title="Obrolan"
      description="Pesan dengan teman sekelas. Semua percakapan di sini adalah data contoh."
      actions={<Button icon={<MessageSquarePlus aria-hidden className="size-5" />} onClick={() => setCompose(true)}>Mulai obrolan</Button>}
    />
  );
  if (view === "loading") return <div className="mx-auto max-w-[1280px]">{header}<SkeletonList rows={4} label="Memuat obrolan" /></div>;
  if (view === "error") return <div className="mx-auto max-w-[1280px]">{header}<ErrorState title="Obrolan belum dapat dimuat" onRetry={retry} /></div>;

  const rows = view === "empty" ? [] : all;
  const term = q.trim().toLowerCase();
  const shown = rows.filter((c) => (c.name + " " + c.preview).toLowerCase().includes(term));
  const me = user ? users[user.role].displayName : "";

  const list = (
    <div className="flex min-h-0 flex-col gap-3">
      <SearchInput label="Cari percakapan" value={q} onChange={setQ} placeholder="Cari nama atau pesan" />
      {view === "stale" && <SyncNote stale onRefresh={markSynced} />}
      {rows.length === 0 ? (
        <EmptyState icon={<MessagesSquare />} title="Belum ada percakapan" action={<Button variant="secondary" onClick={() => setCompose(true)}>Mulai obrolan</Button>}>
          Mulai obrolan dengan teman sekelas. Pesan hanya tersimpan di sesi demo ini.
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState icon={<SearchX />} title={`Tidak ada percakapan untuk “${q}”`} action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>} />
      ) : (
        <ul className="flex min-h-0 flex-col gap-1 lg:overflow-y-auto lg:overscroll-contain" aria-label="Daftar percakapan">
          {shown.map((c) => {
            const on = c.id === selectedId;
            return (
              <li key={c.id}>
                <Link
                  to={`/app/obrolan/${c.id}`}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-[72px] items-center gap-3 rounded-lg border px-3 py-3 outline-offset-[-3px] ${on ? "border-primary/40 bg-green-soft" : "border-transparent hover:bg-subtle"}`}
                >
                  <Avatar initials={c.initials} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={`min-w-0 flex-1 truncate text-label ${c.unread ? "font-bold" : "font-semibold"}`}>{c.name}</span>
                      <time dateTime={c.at.toISOString()} className="shrink-0 text-caption text-muted tabular">{sameDay(c.at, DEMO_NOW) ? time(c.at) : shortDate(c.at)}</time>
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={`min-w-0 flex-1 truncate text-label ${c.unread ? "text-ink" : "text-muted"}`}>{c.preview}</span>
                      {c.unread > 0 && <Badge tone="success" className="tabular">{c.unread} baru<span className="sr-only"> pesan belum dibaca</span></Badge>}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1280px]">
      {header}
      {desktop ? (
        <div className="grid h-[min(760px,calc(100dvh-240px))] min-h-[480px] grid-cols-[340px_minmax(0,1fr)] gap-6">
          {list}
          <section aria-label="Percakapan terpilih" className="min-h-0 overflow-hidden rounded-lg border border-line bg-surface">
            {selectedId ? <ChatThreadView id={selectedId} mode="pane" headingLevel={2} /> : (
              <div className="flex h-full items-center justify-center">
                <EmptyState icon={<MessagesSquare />} title="Pilih percakapan">Pilih percakapan di sebelah kiri untuk membaca dan membalas pesan.</EmptyState>
              </div>
            )}
          </section>
        </div>
      ) : <div className="max-w-[760px] md:mx-auto">{list}</div>}

      <Dialog open={compose} onClose={() => setCompose(false)} variant="sheet" title="Mulai obrolan" description="Pilih teman sekelas. Daftar ini data contoh, tidak ada pesan yang dikirim ke orang sungguhan.">
        <div className="mb-3"><DemoTag /></div>
        <ul className="flex flex-col gap-1">
          {participants.filter((p) => p.name !== me).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => { setCompose(false); nav(`/app/obrolan/${startConversation(p.id)}`); }}
                className="flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-subtle"
              >
                <Avatar initials={p.initials} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-label font-semibold [overflow-wrap:anywhere]">{p.name}</span>
                  <span className="block text-caption text-muted tabular">NIM {p.idLabel} (demo)</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </div>
  );
}
