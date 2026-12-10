// Real chat: conversation list (direct chats and class groups) with the selected thread beside it on wide screens.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@/lib/router";
import { MessageSquarePlus, MessagesSquare, ShieldOff, Users } from "lucide-react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle, useMedia } from "../../lib/hooks";
import { useAppState } from "../../lib/app-state";
import { Alert, Avatar, Badge, EmptyState, ErrorState, PageHeader, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import { SearchInput } from "../ui/forms";
import { Dialog } from "../ui/overlay";
import { ServerThread } from "./ServerThread";
import { initialsOf, ROLE_LABEL, type ChatConversation, type ChatPerson } from "./server-chat";

const when = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
};

export function ServerChat({ selectedId }: { selectedId?: string }) {
  useDocumentTitle("Obrolan");
  const desktop = useMedia("(min-width: 1024px)");
  const nav = useNavigate();
  const { toast } = useAppState();
  const { data, loading, error, reload } = useApi<ChatConversation[]>("/api/v1/chat/conversations");
  const [q, setQ] = useState("");
  const [compose, setCompose] = useState(false);
  const [blocks, setBlocks] = useState(false);

  // Keep unread counts fresh while the screen is open.
  useEffect(() => { const t = setInterval(reload, 20000); return () => clearInterval(t); }, [reload]);
  const refresh = useCallback(() => reload(), [reload]);

  const selected = data?.find((c) => c.id === selectedId);
  const term = q.trim().toLowerCase();
  const shown = useMemo(() => (data ?? []).filter((c) => `${c.title} ${c.last?.body ?? ""}`.toLowerCase().includes(term)), [data, term]);

  const header = (
    <PageHeader title="Obrolan" description="Pesan dengan teman sekelas, dosen dan asisten, serta grup setiap kelas."
      actions={<div className="flex gap-2"><Button variant="tertiary" icon={<ShieldOff aria-hidden className="size-5" />} onClick={() => setBlocks(true)}>Diblokir</Button><Button icon={<MessageSquarePlus aria-hidden className="size-5" />} onClick={() => setCompose(true)}>Mulai obrolan</Button></div>} />
  );

  if (selectedId && !desktop) {
    if (loading) return <SkeletonList rows={3} label="Memuat percakapan" />;
    if (!selected) return <EmptyState icon={<MessagesSquare />} title="Percakapan tidak ditemukan" action={<Link to="/app/obrolan" className="font-semibold text-primary underline">Kembali ke obrolan</Link>}>Percakapan ini tidak ada atau Anda bukan anggotanya.</EmptyState>;
    return <ServerThread key={selected.id} conversation={selected} mode="page" onChanged={refresh} />;
  }
  if (loading && !data) return <div className="mx-auto max-w-[1280px]">{header}<SkeletonList rows={4} label="Memuat obrolan" /></div>;
  if (error && !data) return <div className="mx-auto max-w-[1280px]">{header}<ErrorState title="Obrolan belum dapat dimuat" onRetry={reload}>{error.status === 404 ? "Fitur pesan belum diaktifkan." : error.message}</ErrorState></div>;

  const list = (
    <div className="flex min-h-0 flex-col gap-3">
      <SearchInput label="Cari percakapan" value={q} onChange={setQ} placeholder="Cari nama atau pesan" />
      {(data ?? []).length === 0 ? (
        <EmptyState icon={<MessagesSquare />} title="Belum ada percakapan" action={<Button variant="secondary" onClick={() => setCompose(true)}>Mulai obrolan</Button>}>Grup kelas muncul di sini setelah Anda terdaftar di sebuah kelas.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState icon={<MessagesSquare />} title={`Tidak ada percakapan untuk “${q}”`} action={<Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button>} />
      ) : (
        <ul className="flex min-h-0 flex-col gap-1 lg:overflow-y-auto lg:overscroll-contain" aria-label="Daftar percakapan">
          {shown.map((c) => (
            <li key={c.id}>
              <Link to={`/app/obrolan/${c.id}`} aria-current={c.id === selectedId ? "page" : undefined}
                className={`flex min-h-[72px] items-center gap-3 rounded-lg border px-3 py-3 outline-offset-[-3px] ${c.id === selectedId ? "border-primary/40 bg-green-soft" : "border-transparent hover:bg-subtle"}`}>
                {c.kind === "class" ? <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-forest text-white"><Users className="size-5" /></span> : <Avatar initials={initialsOf(c.title)} />}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className={`min-w-0 flex-1 truncate text-label ${c.unread ? "font-bold" : "font-semibold"}`}>{c.title}</span>
                    {c.lastMessageAt && <time dateTime={c.lastMessageAt} className="shrink-0 text-caption text-muted tabular">{when(c.lastMessageAt)}</time>}
                  </span>
                  <span className="mt-0.5 flex items-center gap-2">
                    <span className={`min-w-0 flex-1 truncate text-label ${c.unread ? "text-ink" : "text-muted"}`}>{c.last ? `${c.kind === "class" ? `${c.last.senderName.split(" ")[0]}: ` : ""}${c.last.body}` : c.subtitle ?? "Belum ada pesan"}</span>
                    {c.unread > 0 && <Badge tone="success" className="tabular">{c.unread} baru<span className="sr-only"> pesan belum dibaca</span></Badge>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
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
            {selected ? <ServerThread key={selected.id} conversation={selected} mode="pane" onChanged={refresh} /> : (
              <div className="flex h-full items-center justify-center"><EmptyState icon={<MessagesSquare />} title="Pilih percakapan">Pilih percakapan di sebelah kiri untuk membaca dan membalas pesan.</EmptyState></div>
            )}
          </section>
        </div>
      ) : <div className="max-w-[760px] md:mx-auto">{list}</div>}

      <NewChatDialog open={compose} onClose={() => setCompose(false)} onOpen={(conversationId) => { setCompose(false); reload(); nav(`/app/obrolan/${conversationId}`); }} />
      <BlockedDialog open={blocks} onClose={() => setBlocks(false)} onChanged={() => { reload(); toast("Daftar blokir diperbarui.", "success"); }} />
    </div>
  );
}

function NewChatDialog({ open, onClose, onOpen }: { open: boolean; onClose: () => void; onOpen: (conversationId: string) => void }) {
  const [q, setQ] = useState("");
  const { data, loading, error } = useApi<ChatPerson[]>(open ? `/api/v1/chat/people?q=${encodeURIComponent(q.trim())}&limit=30` : null);
  const [error2, setError2] = useState("");
  const start = async (person: ChatPerson) => {
    setError2("");
    try { onOpen((await api<{ id: string }>("/api/v1/chat/conversations", { method: "POST", body: { userId: person.id } })).data.id); } catch (e) { setError2((e as ApiError).message); }
  };
  return (
    <Dialog open={open} onClose={onClose} variant="sheet" title="Mulai obrolan" description="Anda dapat mengirim pesan kepada orang yang berada di kelas yang sama dengan Anda.">
      <div className="flex flex-col gap-3">
        <SearchInput label="Cari nama" value={q} onChange={setQ} placeholder="Ketik nama" />
        {error2 && <Alert tone="error" title="Belum dapat membuka obrolan">{error2}</Alert>}
        {loading ? <SkeletonList rows={3} label="Memuat daftar" /> : error ? <p role="alert" className="text-label text-danger">{error.message}</p> : (data ?? []).length === 0 ? (
          <p className="py-6 text-center text-label text-muted">Tidak ada orang yang cocok di kelas Anda.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {data!.map((p) => (
              <li key={p.id}><button type="button" onClick={() => void start(p)} className="flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-subtle">
                <Avatar initials={initialsOf(p.name)} size="sm" /><span className="min-w-0 flex-1"><span className="block text-label font-semibold [overflow-wrap:anywhere]">{p.name}</span><span className="block text-caption text-muted">{ROLE_LABEL[p.role]}</span></span>
              </button></li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

function BlockedDialog({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged: () => void }) {
  const { data, loading, error, reload } = useApi<ChatPerson[]>(open ? "/api/v1/chat/blocks" : null);
  const unblock = async (id: string) => { try { await api(`/api/v1/chat/blocks/${id}`, { method: "DELETE" }); reload(); onChanged(); } catch { /* shown on retry */ } };
  return (
    <Dialog open={open} onClose={onClose} title="Orang yang Anda blokir" description="Mereka tidak dapat mengirim pesan kepada Anda dan pesannya tidak tampil.">
      {loading ? <SkeletonList rows={2} label="Memuat" /> : error ? <p role="alert" className="text-label text-danger">{error.message}</p> : (data ?? []).length === 0 ? <p className="py-4 text-label text-muted">Anda belum memblokir siapa pun.</p> : (
        <ul className="flex flex-col gap-2">{data!.map((p) => <li key={p.id} className="flex items-center gap-3"><span className="min-w-0 flex-1 text-label font-semibold [overflow-wrap:anywhere]">{p.name}</span><Button variant="secondary" size="sm" onClick={() => void unblock(p.id)}>Buka blokir<span className="sr-only"> {p.name}</span></Button></li>)}</ul>
      )}
    </Dialog>
  );
}
