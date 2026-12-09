import { randomUUID } from "node:crypto";
import type { ConversationDto, MessageDto, MessagesQuery, PeopleQuery, PersonDto, SendMessageInput } from "../models/chat-schema";
import { hasPermission, requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";
import type { RealtimeEvent } from "./realtime/realtime-transport";

export interface ChatActor { id: string; role: AppRole }

export const MAX_MESSAGES_PER_MINUTE = 15;
export const DUPLICATE_WINDOW_SECONDS = 30;
export const MESSAGE_RETENTION_MONTHS = 12;
export const chatChannel = (conversationId: string) => `conversation:${conversationId}`;

export interface ConversationRecord { id: string; kind: "direct" | "class"; offeringId: string | null; peerId: string | null }

export interface ChatRepository {
  listConversations(userId: string): Promise<ConversationDto[]>;
  findConversation(id: string, viewerId: string): Promise<ConversationRecord | null>;
  /** Direct chats: the viewer is a member. Class groups: the viewer is enrolled, teaches the class or assists in it. */
  canAccess(conversationId: string, userId: string): Promise<boolean>;
  findPerson(id: string): Promise<(PersonDto & { disabled: boolean }) | null>;
  shareClass(a: string, b: string): Promise<boolean>;
  /** True when either person has blocked the other. */
  isBlocked(a: string, b: string): Promise<boolean>;
  openDirect(a: string, b: string): Promise<string>;
  listPeople(userId: string, query: PeopleQuery): Promise<PersonDto[]>;
  listMessages(conversationId: string, viewerId: string, query: MessagesQuery): Promise<MessageDto[]>;
  countRecentMessages(senderId: string, since: Date): Promise<number>;
  hasRecentDuplicate(senderId: string, conversationId: string, body: string, since: Date): Promise<boolean>;
  attachmentUsable(userId: string, mediaId: string): Promise<boolean>;
  /** Stores the message and returns it with the people who should get a "new message" notification (those with nothing unread yet). */
  createMessage(input: { id: string; conversationId: string; sender: ChatActor; body: string; attachmentId: string | null; at: Date }): Promise<{ message: MessageDto; notify: string[] }>;
  notify(userIds: string[], title: string, conversationId: string): Promise<void>;
  markRead(conversationId: string, userId: string, upToSeq: number | null): Promise<void>;
  listBlocks(userId: string): Promise<PersonDto[]>;
  addBlock(blockerId: string, blockedId: string): Promise<void>;
  removeBlock(blockerId: string, blockedId: string): Promise<void>;
  setHidden(messageId: string, hidden: boolean, actorId: string, at: Date): Promise<{ conversationId: string; seq: number } | null>;
  /** Deletes messages older than the cutoff and returns the storage keys of attachments that were only used by them. */
  purgeMessagesBefore(cutoff: Date): Promise<{ deleted: number; mediaKeys: string[] }>;
}

export interface ChatDependencies {
  repository: ChatRepository;
  audit(event: AuditEventInput): Promise<void>;
  publish?(channel: string, event: RealtimeEvent): void;
  now?: () => Date;
}

const clock = (d: ChatDependencies) => d.now?.() ?? new Date();
const notFound = () => new AppError("NOT_FOUND", 404, "Percakapan tidak ditemukan.");
const CANNOT_SEND = "Pesan tidak dapat dikirim ke pengguna ini.";

export async function listConversations(actor: ChatActor, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  return deps.repository.listConversations(actor.id);
}

export async function listPeople(actor: ChatActor, query: PeopleQuery, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  return deps.repository.listPeople(actor.id, query);
}

export async function openDirect(actor: ChatActor, targetId: string, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  if (targetId === actor.id) throw new AppError("INVALID_REQUEST", 400, "Anda tidak dapat mengirim pesan kepada diri sendiri.");
  const target = await deps.repository.findPerson(targetId);
  // Unknown, disabled and not-in-my-classes look identical.
  if (!target || target.disabled || !hasPermission(target.role, "chat:use") || !(await deps.repository.shareClass(actor.id, targetId))) {
    throw new AppError("NOT_FOUND", 404, "Pengguna tidak ditemukan.");
  }
  if (await deps.repository.isBlocked(actor.id, targetId)) throw new AppError("FORBIDDEN", 403, CANNOT_SEND);
  const id = await deps.repository.openDirect(actor.id, targetId);
  return { id };
}

async function access(actor: ChatActor, conversationId: string, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  const record = await deps.repository.findConversation(conversationId, actor.id);
  if (!record || !(await deps.repository.canAccess(conversationId, actor.id))) throw notFound();
  return record;
}

/** Authorization for the realtime stream: the same rule as reading. */
export async function assertCanStream(actor: ChatActor, conversationId: string, deps: ChatDependencies) {
  await access(actor, conversationId, deps);
}

export async function listMessages(actor: ChatActor, conversationId: string, query: MessagesQuery, deps: ChatDependencies) {
  await access(actor, conversationId, deps);
  return deps.repository.listMessages(conversationId, actor.id, query);
}

export async function sendMessage(actor: ChatActor, conversationId: string, input: SendMessageInput, deps: ChatDependencies) {
  const conversation = await access(actor, conversationId, deps);
  if (conversation.kind === "direct") {
    const peer = conversation.peerId ? await deps.repository.findPerson(conversation.peerId) : null;
    if (!peer || peer.disabled || (await deps.repository.isBlocked(actor.id, peer.id))) throw new AppError("FORBIDDEN", 403, CANNOT_SEND);
  }
  const now = clock(deps);
  if ((await deps.repository.countRecentMessages(actor.id, new Date(now.getTime() - 60_000))) >= MAX_MESSAGES_PER_MINUTE) {
    throw new AppError("RATE_LIMITED", 429, "Anda mengirim pesan terlalu cepat. Tunggu sebentar.", { "Retry-After": "30" });
  }
  if (await deps.repository.hasRecentDuplicate(actor.id, conversationId, input.body, new Date(now.getTime() - DUPLICATE_WINDOW_SECONDS * 1000))) {
    throw new AppError("RATE_LIMITED", 429, "Pesan yang sama baru saja dikirim.", { "Retry-After": String(DUPLICATE_WINDOW_SECONDS) });
  }
  if (input.attachmentId && !(await deps.repository.attachmentUsable(actor.id, input.attachmentId))) throw new AppError("INVALID_REQUEST", 400, "Lampiran tidak valid.");

  const { message, notify } = await deps.repository.createMessage({ id: randomUUID(), conversationId, sender: actor, body: input.body, attachmentId: input.attachmentId ?? null, at: now });
  deps.publish?.(chatChannel(conversationId), { id: String(message.seq), type: "message", data: message });
  if (notify.length > 0) await deps.repository.notify(notify, `Pesan baru dari ${message.sender.name}`, conversationId).catch(() => undefined);
  return message;
}

export async function markRead(actor: ChatActor, conversationId: string, upToSeq: number | null, deps: ChatDependencies) {
  await access(actor, conversationId, deps);
  await deps.repository.markRead(conversationId, actor.id, upToSeq);
}

export async function listBlocks(actor: ChatActor, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  return deps.repository.listBlocks(actor.id);
}

export async function blockUser(actor: ChatActor, targetId: string, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  if (targetId === actor.id) throw new AppError("INVALID_REQUEST", 400, "Anda tidak dapat memblokir diri sendiri.");
  const target = await deps.repository.findPerson(targetId);
  if (!target) throw new AppError("NOT_FOUND", 404, "Pengguna tidak ditemukan.");
  await deps.repository.addBlock(actor.id, targetId);
}

export async function unblockUser(actor: ChatActor, targetId: string, deps: ChatDependencies) {
  requirePermission(actor, "chat:use");
  await deps.repository.removeBlock(actor.id, targetId);
}

/** Moderators hide or restore a message; the text stays in the database for the review but is no longer served. */
export async function setMessageHidden(actor: ChatActor, messageId: string, hidden: boolean, deps: ChatDependencies) {
  requirePermission(actor, "moderation:manage");
  const found = await deps.repository.setHidden(messageId, hidden, actor.id, clock(deps));
  if (!found) throw new AppError("NOT_FOUND", 404, "Pesan tidak ditemukan.");
  deps.publish?.(chatChannel(found.conversationId), { id: String(found.seq), type: hidden ? "hidden" : "restored", data: { id: messageId } });
  await deps.audit({ actor, action: hidden ? "message.hidden" : "message.restored", targetType: "message", targetId: messageId });
}

/** Retention job: removes messages past the retention period. Attachment files are deleted by the caller from the returned keys. */
export async function purgeExpiredMessages(now: Date, deps: Pick<ChatDependencies, "repository">) {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - MESSAGE_RETENTION_MONTHS);
  return { cutoff, ...(await deps.repository.purgeMessagesBefore(cutoff)) };
}
