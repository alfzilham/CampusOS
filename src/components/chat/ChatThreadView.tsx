// One conversation: day-separated bubbles + composer. `pane` = inside the desktop split (internal scroll);
// `page` = mobile route (composer sticky above the bottom nav and safe area).
import { Fragment, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Check, CircleAlert, LoaderCircle, MessagesSquare, RefreshCw, Send, Trash2 } from "lucide-react";
import { Avatar, DemoTag, EmptyState } from "../ui/display";
import { Button, ButtonLink } from "../ui/Button";
import { TextArea } from "../ui/forms";
import { useDemo } from "../../lib/demo";
import { DEMO_NOW, addDays, longDate, sameDay, time, ymd } from "../../lib/format";
import { addMessage, markRead, removeMessage, setStatus, useConversation, type Msg } from "./store";

const dayLabel = (d: Date) => (sameDay(d, DEMO_NOW) ? "Hari ini" : sameDay(d, addDays(DEMO_NOW, -1)) ? "Kemarin" : longDate(d));

export function ChatThreadView({ id, mode, headingLevel = 1 }: { id: string; mode: "page" | "pane"; headingLevel?: 1 | 2 }) {
  const convo = useConversation(id);
  const { online } = useDemo();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const onlineRef = useRef(online);
  useEffect(() => { onlineRef.current = online; }, [online]);
  const fieldId = useId();
  const H = `h${headingLevel}` as "h1";

  useEffect(() => { markRead(id); }, [id]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [convo?.messages.length]);

  if (!convo)
    return (
      <EmptyState icon={<MessagesSquare />} title="Percakapan tidak ditemukan" action={<ButtonLink to="/app/obrolan" variant="secondary">Kembali ke obrolan</ButtonLink>}>
        Percakapan ini tidak ada atau sudah dihapus dari perangkat.
      </EmptyState>
    );

  const deliver = (msgId: string) => {
    setStatus(id, msgId, "sending");
    // shortcut: fixed 700ms mock delivery, replace with the real send once chat integration exists
    setTimeout(() => setStatus(id, msgId, onlineRef.current ? "sent" : "unsent"), 700);
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) { setError("Tulis pesan terlebih dahulu."); return; }
    setError("");
    setText("");
    const msgId = addMessage(id, body, online ? "sending" : "unsent");
    if (online) deliver(msgId);
  };

  const pane = mode === "pane";
  return (
    <div className={pane ? "flex h-full min-h-0 flex-col" : "flex flex-col"}>
      <div className={`flex items-center gap-3 border-b border-line pb-3 ${pane ? "px-5 pt-4" : ""}`}>
        <Avatar initials={convo.initials} />
        <div className="min-w-0 flex-1">
          <H className={`font-bold [overflow-wrap:anywhere] ${headingLevel === 1 ? "text-h2" : "text-h3"}`}>{convo.name}</H>
          <p className="text-caption text-muted">Percakapan demo, tidak terhubung ke layanan pesan</p>
        </div>
        <DemoTag />
      </div>

      <div className={pane ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4" : "py-4"}>
        {convo.messages.length === 0 ? (
          <p className="py-10 text-center text-label text-muted">Belum ada pesan. Tulis pesan pertama di bawah.</p>
        ) : (
          <ol className="flex flex-col gap-2" aria-label={`Pesan dengan ${convo.name}`}>
            {convo.messages.map((m, i) => (
              <Fragment key={m.id}>
                {(i === 0 || ymd(convo.messages[i - 1].at) !== ymd(m.at)) && (
                  <li className="my-2 flex justify-center">
                    <span className="rounded-full bg-subtle px-3 py-1 text-caption font-semibold text-muted">{dayLabel(m.at)}</span>
                  </li>
                )}
                <Bubble m={m} onRetry={() => deliver(m.id)} onDelete={() => removeMessage(id, m.id)} online={online} />
              </Fragment>
            ))}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={send}
        className={pane
          ? "border-t border-line px-5 py-3"
          : "sticky bottom-[calc(64px+env(safe-area-inset-bottom))] -mx-4 border-t border-line bg-bg px-4 py-3 md:bottom-0 md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"}
      >
        <label htmlFor={fieldId} className="sr-only">Tulis pesan untuk {convo.name}</label>
        <div className="flex items-end gap-2">
          <TextArea
            id={fieldId}
            rows={1}
            value={text}
            invalid={!!error}
            aria-describedby={`${fieldId}-s`}
            onChange={(e) => { setText(e.target.value); if (error) setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            placeholder="Tulis pesan"
            className="max-h-36 min-h-12 flex-1 resize-none"
          />
          <Button type="submit" icon={<Send aria-hidden className="size-5" />} className="h-12">Kirim</Button>
        </div>
        <p id={`${fieldId}-s`} className={`mt-1.5 text-caption ${error ? "font-semibold text-danger" : "text-muted"}`}>
          {error || (online ? "Pesan hanya disimpan di sesi ini (demo)." : "Anda offline. Pesan disimpan sebagai draf belum terkirim.")}
        </p>
      </form>
    </div>
  );
}

function Bubble({ m, online, onRetry, onDelete }: { m: Msg; online: boolean; onRetry: () => void; onDelete: () => void }) {
  return (
    <li className={`flex flex-col ${m.mine ? "items-end" : "items-start"}`}>
      <span className="sr-only">{m.mine ? "Anda" : "Teman"}:</span>
      <div className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-body [overflow-wrap:anywhere] md:max-w-[70%] ${
        m.status === "unsent" ? "border border-dashed border-danger bg-surface" : m.mine ? "rounded-br-sm bg-primary text-on-primary" : "rounded-bl-sm border border-line bg-surface"
      }`}>
        {m.body}
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-caption text-muted" aria-live="polite">
        <time dateTime={m.at.toISOString()} className="tabular">{time(m.at)}</time>
        {m.status === "sending" && <><LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />Mengirim…</>}
        {m.status === "sent" && <><Check aria-hidden className="size-3.5" />Terkirim (demo)</>}
        {m.status === "unsent" && <span className="flex items-center gap-1 font-semibold text-danger"><CircleAlert aria-hidden className="size-3.5" />Belum terkirim</span>}
      </div>
      {m.status === "unsent" && (
        <div className="mt-1 flex flex-wrap justify-end gap-1">
          <Button size="sm" variant="tertiary" onClick={onRetry} disabled={!online} disabledReason="Perlu koneksi internet" icon={<RefreshCw aria-hidden className="size-4" />}>Kirim ulang</Button>
          <Button size="sm" variant="tertiary" className="text-danger" onClick={onDelete} icon={<Trash2 aria-hidden className="size-4" />}>Hapus</Button>
        </div>
      )}
    </li>
  );
}
