// One real conversation: polling is the source of truth, Server-Sent Events only make it faster.
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Ban, Flag, MessagesSquare, Paperclip, Send, X } from "lucide-react";
import { api, ApiError, formatBytes, openMediaFile, uploadMedia } from "../../lib/staff-api";
import { useAppState } from "../../lib/app-state";
import { Alert, Avatar, EmptyState, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import { TextArea } from "../ui/forms";
import { Dialog } from "../ui/overlay";
import { initialsOf, REPORT_REASONS, type ChatConversation, type ChatMedia, type ChatMessage } from "./server-chat";

const POLL_MS = 5000;
const FULL_REFRESH_EVERY = 6;
const ALLOWED = ".pdf,.png,.jpg,.jpeg,.webp,.txt";

const time = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });

function merge(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const bySeq = new Map(current.map((m) => [m.seq, m]));
  for (const m of incoming) bySeq.set(m.seq, m);
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

export function ServerThread({ conversation, mode, onChanged }: { conversation: ChatConversation; mode: "page" | "pane"; onChanged: () => void }) {
  const { user, toast } = useAppState();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState<ChatMedia | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<ChatMessage | null>(null);
  const [confirmBlock, setConfirmBlock] = useState<{ id: string; name: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastSeq = useRef(0);
  const ticks = useRef(0);
  const fieldId = useId();
  const id = conversation.id;
  const mine = user?.id;

  const markRead = useCallback(() => { api(`/api/v1/chat/conversations/${id}/read`, { method: "POST", body: {} }).then(onChanged).catch(() => undefined); }, [id, onChanged]);

  const fetchWindow = useCallback(async (after?: number) => {
    const { data } = await api<ChatMessage[]>(`/api/v1/chat/conversations/${id}/messages?limit=50${after ? `&after=${after}` : ""}`);
    return data;
  }, [id]);

  const apply = useCallback((incoming: ChatMessage[]) => {
    if (incoming.length === 0) return;
    setMessages((current) => merge(current ?? [], incoming));
    lastSeq.current = Math.max(lastSeq.current, ...incoming.map((m) => m.seq));
  }, []);

  useEffect(() => {
    let live = true;
    fetchWindow().then((data) => { if (!live) return; setMessages(data); lastSeq.current = data.reduce((m, x) => Math.max(m, x.seq), 0); markRead(); })
      .catch((e: ApiError) => { if (live) setLoadError(e.status === 404 ? "Percakapan tidak ditemukan atau Anda tidak lagi menjadi anggotanya." : e.message); });

    const timer = setInterval(async () => {
      ticks.current += 1;
      try {
        // Every few polls re-read the whole window so hidden messages disappear too.
        if (ticks.current % FULL_REFRESH_EVERY === 0) { const all = await fetchWindow(); if (live) { setMessages(all); lastSeq.current = all.reduce((m, x) => Math.max(m, x.seq), lastSeq.current); } return; }
        const fresh = await fetchWindow(lastSeq.current);
        if (live && fresh.length > 0) { apply(fresh); markRead(); }
      } catch { /* the next tick retries */ }
    }, POLL_MS);

    let source: EventSource | null = null;
    if (typeof EventSource !== "undefined") {
      source = new EventSource(`/api/v1/chat/conversations/${id}/stream`);
      source.addEventListener("message", (event) => { try { apply([JSON.parse((event as MessageEvent).data as string) as ChatMessage]); markRead(); } catch { /* ignore malformed events */ } });
      source.addEventListener("hidden", (event) => { try { const { id: hiddenId } = JSON.parse((event as MessageEvent).data as string) as { id: string }; setMessages((c) => c?.map((m) => (m.id === hiddenId ? { ...m, body: null, hidden: true, attachment: null } : m)) ?? c); } catch { /* ignore */ } });
      source.onerror = () => { /* the browser reconnects; polling covers gaps */ };
    }
    return () => { live = false; clearInterval(timer); source?.close(); };
  }, [id, fetchWindow, apply, markRead]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [messages?.length]);

  const pick = async (picked: File | undefined) => {
    if (!picked) return;
    setError(""); setUploading(true);
    try { setFile((await uploadMedia<ChatMedia>(picked, "message")).data); } catch (e) { setError((e as ApiError).message); } finally { setUploading(false); }
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body) { setError("Tulis pesan terlebih dahulu."); return; }
    setError(""); setSending(true);
    try {
      const { data } = await api<ChatMessage>(`/api/v1/chat/conversations/${id}/messages`, { method: "POST", body: { body, ...(file ? { attachmentId: file.id } : {}) } });
      apply([data]); setText(""); setFile(null); onChanged();
    } catch (e) {
      const err = e as ApiError;
      setError(err.status === 403 ? "Pesan tidak dapat dikirim ke pengguna ini." : err.message);
    } finally { setSending(false); }
  };

  const block = async (userId: string) => {
    try { await api("/api/v1/chat/blocks", { method: "POST", body: { userId } }); toast("Pengguna diblokir.", "success"); setConfirmBlock(null); onChanged(); } catch (e) { toast((e as ApiError).message, "error"); }
  };

  const pane = mode === "pane";
  const group = conversation.kind === "class";

  if (loadError) return <EmptyState icon={<MessagesSquare />} title="Percakapan tidak dapat dibuka">{loadError}</EmptyState>;
  return (
    <div className={pane ? "flex h-full min-h-0 flex-col" : "flex flex-col"}>
      <div className={`flex items-center gap-3 border-b border-line pb-3 ${pane ? "px-5 pt-4" : ""}`}>
        <Avatar initials={initialsOf(conversation.title)} tone={group ? "forest" : "green"} />
        <div className="min-w-0 flex-1">
          <h2 className="text-h3 font-bold [overflow-wrap:anywhere]">{conversation.title}</h2>
          <p className="text-caption text-muted">{group ? conversation.subtitle : "Obrolan pribadi"}</p>
        </div>
        {conversation.peer && <Button variant="tertiary" size="sm" icon={<Ban aria-hidden className="size-4" />} onClick={() => setConfirmBlock({ id: conversation.peer!.id, name: conversation.peer!.name })}>Blokir</Button>}
      </div>

      <div className={pane ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4" : "py-4"}>
        {messages === null ? <SkeletonList rows={3} label="Memuat pesan" /> : messages.length === 0 ? (
          <p className="py-10 text-center text-label text-muted">Belum ada pesan. Tulis pesan pertama di bawah.</p>
        ) : (
          <ol className="flex flex-col gap-2" aria-label={`Pesan di ${conversation.title}`}>
            {messages.map((m, i) => {
              const own = m.sender.id === mine;
              return (
                <li key={m.seq} className={`flex flex-col ${own ? "items-end" : "items-start"}`}>
                  {(i === 0 || day(messages[i - 1].createdAt) !== day(m.createdAt)) && <span className="mx-auto my-2 rounded-full bg-subtle px-3 py-1 text-caption font-semibold text-muted">{day(m.createdAt)}</span>}
                  {!own && group && <span className="mb-0.5 text-caption font-semibold text-muted">{m.sender.name}</span>}
                  <div className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-body [overflow-wrap:anywhere] md:max-w-[70%] ${m.hidden ? "border border-dashed border-line bg-subtle italic text-muted" : own ? "rounded-br-sm bg-primary text-on-primary" : "rounded-bl-sm border border-line bg-surface"}`}>
                    {m.hidden ? "Pesan ini disembunyikan oleh moderator." : <span className="whitespace-pre-wrap">{m.body}</span>}
                    {m.attachment && (
                      <button type="button" onClick={() => openMediaFile(m.attachment!.id).catch((e: ApiError) => toast(e.message, "error"))} className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-md bg-black/10 px-2 py-1 text-left text-label font-semibold underline-offset-2 hover:underline">
                        <Paperclip aria-hidden className="size-4 shrink-0" /><span className="min-w-0 flex-1 truncate">{m.attachment.name}</span><span className="shrink-0 text-caption font-normal">{formatBytes(m.attachment.size)}</span>
                      </button>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-caption text-muted">
                    <time dateTime={m.createdAt} className="tabular">{time(m.createdAt)}</time>
                    {!own && !m.hidden && <button type="button" className="inline-flex min-h-8 items-center gap-1 underline-offset-2 hover:underline" onClick={() => setReport(m)}><Flag aria-hidden className="size-3.5" />Laporkan<span className="sr-only"> pesan dari {m.sender.name}</span></button>}
                    {!own && group && !m.hidden && <button type="button" className="inline-flex min-h-8 items-center gap-1 underline-offset-2 hover:underline" onClick={() => setConfirmBlock(m.sender)}><Ban aria-hidden className="size-3.5" />Blokir<span className="sr-only"> {m.sender.name}</span></button>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className={pane ? "border-t border-line px-5 py-3" : "sticky bottom-[calc(64px+env(safe-area-inset-bottom))] -mx-4 border-t border-line bg-bg px-4 py-3 md:bottom-0 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"}>
        <label htmlFor={fieldId} className="sr-only">Tulis pesan untuk {conversation.title}</label>
        {file && (
          <p className="mb-2 flex items-center gap-2 rounded-md bg-subtle px-3 py-2 text-label"><Paperclip aria-hidden className="size-4" /><span className="min-w-0 flex-1 truncate">{file.name} ({formatBytes(file.size)})</span>
            <button type="button" aria-label="Lepas lampiran" className="inline-flex size-8 items-center justify-center rounded-md hover:bg-line" onClick={() => setFile(null)}><X aria-hidden className="size-4" /></button></p>
        )}
        <div className="flex items-end gap-2">
          <label className="inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md border border-control hover:bg-subtle focus-within:outline focus-within:outline-2">
            <Paperclip aria-hidden className="size-5" /><span className="sr-only">{uploading ? "Mengunggah berkas" : "Lampirkan berkas"}</span>
            <input type="file" accept={ALLOWED} className="sr-only" disabled={uploading || !!file} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <TextArea id={fieldId} rows={1} maxLength={2000} value={text} invalid={!!error} aria-describedby={`${fieldId}-s`} placeholder="Tulis pesan"
            onChange={(e) => { setText(e.target.value); if (error) setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            className="max-h-36 min-h-12 flex-1 resize-none" />
          <Button type="submit" disabled={sending || uploading} icon={<Send aria-hidden className="size-5" />} className="h-12">Kirim</Button>
        </div>
        <p id={`${fieldId}-s`} role={error ? "alert" : undefined} className={`mt-1.5 text-caption ${error ? "font-semibold text-danger" : "text-muted"}`}>{error || "PDF, gambar atau teks, maksimal 4 MB."}</p>
      </form>

      <ReportDialog message={report} onClose={() => setReport(null)} />
      <Dialog open={!!confirmBlock} onClose={() => setConfirmBlock(null)} title={`Blokir ${confirmBlock?.name ?? ""}?`} footer={<><Button variant="secondary" onClick={() => setConfirmBlock(null)}>Batal</Button><Button onClick={() => confirmBlock && void block(confirmBlock.id)}>Blokir</Button></>}>
        <p>Orang ini tidak dapat mengirim pesan kepada Anda dan pesannya tidak lagi tampil, termasuk di grup kelas. Anda dapat membuka blokir kapan saja dari daftar blokir.</p>
      </Dialog>
    </div>
  );
}

export function ReportDialog({ message, onClose }: { message: ChatMessage | null; onClose: () => void }) {
  const { toast } = useAppState();
  const [reason, setReason] = useState<string>("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    if (!message) return;
    setBusy(true); setError("");
    try { await api("/api/v1/reports", { method: "POST", body: { targetType: "message", targetId: message.id, reason, ...(details.trim() ? { details: details.trim() } : {}) } }); toast("Laporan terkirim. Terima kasih.", "success"); setDetails(""); onClose(); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <Dialog open={!!message} onClose={onClose} title="Laporkan pesan" description={message ? `Dari ${message.sender.name}` : undefined} busy={busy}
      footer={<><Button variant="secondary" onClick={onClose}>Batal</Button><Button onClick={() => void submit()} disabled={busy}>{busy ? "Mengirim…" : "Kirim laporan"}</Button></>}>
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-label font-semibold">Alasan
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-12 rounded-md border border-control bg-surface px-3 text-body font-normal">{REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1.5 text-label font-semibold">Keterangan (opsional)
          <TextArea rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
        </label>
        {error && <Alert tone="error" title="Belum dapat mengirim laporan">{error}</Alert>}
      </div>
    </Dialog>
  );
}
