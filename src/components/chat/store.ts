// Session-only chat store (demo): fixture conversations plus messages sent in this session. Nothing leaves the browser.
import { useSyncExternalStore } from "react";
import { conversations as seed, participants, type Conversation } from "../../lib/fixtures";
import { DEMO_NOW } from "../../lib/format";

export type MsgStatus = "sending" | "sent" | "unsent";
export interface Msg { id: string; mine: boolean; body: string; at: Date; status?: MsgStatus }
export interface Convo extends Omit<Conversation, "messages"> { messages: Msg[] }

let state: Convo[] = seed.map((c) => ({ ...c, messages: c.messages.map((m) => ({ ...m, status: m.unsent ? "unsent" : m.mine ? "sent" : undefined })) }));
const subs = new Set<() => void>();
let seq = 0;
let clock = DEMO_NOW.getTime();

const set = (next: Convo[]) => { state = next; subs.forEach((f) => f()); };
const patch = (id: string, f: (c: Convo) => Convo) => set(state.map((c) => (c.id === id ? f(c) : c)));
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const useConversations = () => useSyncExternalStore(subscribe, () => state);
export const useConversation = (id: string | undefined) => useSyncExternalStore(subscribe, () => state.find((c) => c.id === id));

export const markRead = (id: string) => { if (state.find((c) => c.id === id)?.unread) patch(id, (c) => ({ ...c, unread: 0 })); };

/** Adds a message; offline messages stay as an unsent draft (never auto-queued). Returns the new id. */
export function addMessage(convoId: string, body: string, status: MsgStatus) {
  const id = `local-${++seq}`;
  clock += 60_000; // each demo message is one minute after the last
  const at = new Date(clock);
  patch(convoId, (c) => ({ ...c, preview: body, at, messages: [...c.messages, { id, mine: true, body, at, status }] }));
  return id;
}
export const setStatus = (convoId: string, msgId: string, status: MsgStatus) =>
  patch(convoId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, status } : m)) }));
export const removeMessage = (convoId: string, msgId: string) =>
  patch(convoId, (c) => ({ ...c, messages: c.messages.filter((m) => m.id !== msgId) }));

/** Compose: reuse an existing conversation with that person or start an empty one. */
export function startConversation(participantId: string) {
  const p = participants.find((x) => x.id === participantId)!;
  const existing = state.find((c) => c.name === p.name);
  if (existing) return existing.id;
  const id = `baru-${p.id}`;
  set([{ id, name: p.name, initials: p.initials, preview: "Belum ada pesan", at: DEMO_NOW, unread: 0, messages: [] }, ...state]);
  return id;
}
