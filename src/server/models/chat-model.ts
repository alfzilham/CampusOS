import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import type { ConversationDto, MessageDto, PersonDto } from "./chat-schema";
import { canAccessConversation } from "./chat-access";
import { toMediaDto } from "./media-model";
import type { ChatRepository } from "../services/chat-service";

const CHAT_ROLES = ["student", "assistant", "lecturer"] as const;
type ChatRole = (typeof CHAT_ROLES)[number];

const messageInclude = {
  sender: { select: { id: true, name: true } },
  attachment: true,
} satisfies Prisma.MessageInclude;
type MessageRow = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

export function toMessageDto(m: MessageRow): MessageDto {
  const hidden = m.hiddenAt !== null;
  return {
    id: m.id, seq: Number(m.seq), conversationId: m.conversationId, sender: m.sender,
    body: hidden ? null : m.body, hidden,
    attachment: !hidden && m.attachment && !m.attachment.deletedAt ? toMediaDto(m.attachment) : null,
    createdAt: m.createdAt.toISOString(),
  };
}

const directKey = (a: string, b: string) => [a, b].sort().join(":");

/** Active classes the user belongs to in any role. */
async function offeringIdsFor(userId: string): Promise<string[]> {
  const prisma = getPrisma();
  const [enrolled, taught, assisting] = await Promise.all([
    prisma.enrollment.findMany({ where: { studentId: userId, status: "ENROLLED", offering: { archived: false } }, select: { offeringId: true } }),
    prisma.classOffering.findMany({ where: { lecturerId: userId, archived: false }, select: { id: true } }),
    prisma.labAssignment.findMany({ where: { assistantId: userId, offering: { archived: false } }, select: { offeringId: true } }),
  ]);
  return [...new Set([...enrolled.map((e) => e.offeringId), ...taught.map((o) => o.id), ...assisting.map((a) => a.offeringId)])];
}

async function participantIds(offeringIds: string[]): Promise<string[]> {
  if (offeringIds.length === 0) return [];
  const prisma = getPrisma();
  const [students, lecturers, assistants] = await Promise.all([
    prisma.enrollment.findMany({ where: { offeringId: { in: offeringIds }, status: "ENROLLED" }, select: { studentId: true }, take: 5000 }),
    prisma.classOffering.findMany({ where: { id: { in: offeringIds }, lecturerId: { not: null } }, select: { lecturerId: true } }),
    prisma.labAssignment.findMany({ where: { offeringId: { in: offeringIds } }, select: { assistantId: true }, take: 500 }),
  ]);
  return [...new Set([...students.map((s) => s.studentId), ...lecturers.map((l) => l.lecturerId as string), ...assistants.map((a) => a.assistantId)])];
}

async function blockedByViewer(viewerId: string): Promise<string[]> {
  return (await getPrisma().userBlock.findMany({ where: { blockerId: viewerId }, select: { blockedId: true } })).map((b) => b.blockedId);
}

const asPerson = (u: { id: string; name: string; role: string }): PersonDto => ({ id: u.id, name: u.name, role: u.role as ChatRole });

export const chatRepository: ChatRepository = {
  async listConversations(userId) {
    const prisma = getPrisma();
    const offeringIds = await offeringIdsFor(userId);
    // Class groups are created on first use; the user starts with nothing unread.
    if (offeringIds.length > 0) {
      await prisma.conversation.createMany({ data: offeringIds.map((offeringId) => ({ id: randomUUID(), kind: "CLASS" as const, offeringId })), skipDuplicates: true });
    }
    const classConversations = await prisma.conversation.findMany({ where: { offeringId: { in: offeringIds } }, include: { offering: { select: { code: true, title: true, section: true } } } });
    const knownMembers = await prisma.conversationMember.findMany({ where: { userId, conversationId: { in: classConversations.map((c) => c.id) } }, select: { conversationId: true } });
    const known = new Set(knownMembers.map((m) => m.conversationId));
    for (const conversation of classConversations.filter((c) => !known.has(c.id))) {
      const latest = await prisma.message.aggregate({ where: { conversationId: conversation.id }, _max: { seq: true } });
      await prisma.conversationMember.createMany({ data: [{ conversationId: conversation.id, userId, lastReadSeq: latest._max.seq ?? BigInt(0) }], skipDuplicates: true });
    }
    const directs = await prisma.conversation.findMany({
      where: { kind: "DIRECT", members: { some: { userId } } },
      include: { members: { include: { user: { select: { id: true, name: true, role: true } } } } },
      orderBy: { lastMessageAt: "desc" }, take: 100,
    });
    const memberships = await prisma.conversationMember.findMany({ where: { userId, conversationId: { in: [...classConversations.map((c) => c.id), ...directs.map((d) => d.id)] } } });
    const readSeq = new Map(memberships.map((m) => [m.conversationId, m.lastReadSeq]));
    const blocked = await blockedByViewer(userId);
    const visible: Prisma.MessageWhereInput = { hiddenAt: null, ...(blocked.length > 0 ? { senderId: { notIn: blocked } } : {}) };

    const summarize = async (conversationId: string) => {
      const [last, unread] = await Promise.all([
        prisma.message.findFirst({ where: { conversationId, ...visible }, orderBy: { seq: "desc" }, include: { sender: { select: { name: true } } } }),
        prisma.message.count({ where: { conversationId, ...visible, seq: { gt: readSeq.get(conversationId) ?? BigInt(0) }, senderId: { not: userId } } }),
      ]);
      return { last: last ? { body: last.body.slice(0, 120), senderName: last.sender.name, createdAt: last.createdAt.toISOString() } : null, unread };
    };

    const items: ConversationDto[] = [];
    for (const c of classConversations) {
      const { last, unread } = await summarize(c.id);
      items.push({ id: c.id, kind: "class", title: `${c.offering!.code} ${c.offering!.title}`, subtitle: `Grup kelas ${c.offering!.section}`, offeringId: c.offeringId, peer: null, last, unread, lastMessageAt: c.lastMessageAt?.toISOString() ?? null });
    }
    for (const c of directs) {
      const peerMember = c.members.find((m) => m.userId !== userId);
      if (!peerMember || blocked.includes(peerMember.userId)) continue;
      const { last, unread } = await summarize(c.id);
      items.push({ id: c.id, kind: "direct", title: peerMember.user.name, subtitle: null, offeringId: null, peer: asPerson(peerMember.user), last, unread, lastMessageAt: c.lastMessageAt?.toISOString() ?? null });
    }
    return items.sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? "") || a.title.localeCompare(b.title));
  },

  async findConversation(id, viewerId) {
    const c = await getPrisma().conversation.findUnique({ where: { id }, include: { members: { select: { userId: true } } } });
    if (!c) return null;
    return { id: c.id, kind: c.kind === "DIRECT" ? "direct" : "class", offeringId: c.offeringId, peerId: c.kind === "DIRECT" ? c.members.find((m) => m.userId !== viewerId)?.userId ?? null : null };
  },

  async canAccess(conversationId, userId) {
    return canAccessConversation(conversationId, userId);
  },

  async findPerson(id) {
    const u = await getPrisma().user.findUnique({ where: { id }, select: { id: true, name: true, role: true, disabledAt: true } });
    return u ? { ...asPerson(u), disabled: u.disabledAt !== null } : null;
  },

  async shareClass(a, b) {
    const ids = await offeringIdsFor(a);
    if (ids.length === 0) return false;
    const prisma = getPrisma();
    const [enrolled, taught, assisting] = await Promise.all([
      prisma.enrollment.count({ where: { offeringId: { in: ids }, studentId: b, status: "ENROLLED" } }),
      prisma.classOffering.count({ where: { id: { in: ids }, lecturerId: b } }),
      prisma.labAssignment.count({ where: { offeringId: { in: ids }, assistantId: b } }),
    ]);
    return enrolled + taught + assisting > 0;
  },

  async isBlocked(a, b) {
    return (await getPrisma().userBlock.count({ where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] } })) > 0;
  },

  async openDirect(a, b) {
    const key = directKey(a, b);
    const prisma = getPrisma();
    const existing = await prisma.conversation.findUnique({ where: { directKey: key }, select: { id: true } });
    if (existing) return existing.id;
    try {
      const created = await prisma.conversation.create({ data: { id: randomUUID(), kind: "DIRECT", directKey: key, members: { create: [{ userId: a }, { userId: b }] } }, select: { id: true } });
      return created.id;
    } catch {
      // Lost a race with the other person opening the same chat.
      return (await prisma.conversation.findUniqueOrThrow({ where: { directKey: key }, select: { id: true } })).id;
    }
  },

  async listPeople(userId, query) {
    const ids = await participantIds(await offeringIdsFor(userId));
    if (ids.length === 0) return [];
    const blocks = await getPrisma().userBlock.findMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] }, select: { blockerId: true, blockedId: true } });
    const hidden = blocks.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId));
    const rows = await getPrisma().user.findMany({
      where: { id: { in: ids.filter((id) => id !== userId && !hidden.includes(id)) }, disabledAt: null, role: { in: [...CHAT_ROLES] }, ...(query.q ? { name: { contains: query.q, mode: "insensitive" } } : {}) },
      orderBy: [{ name: "asc" }, { id: "asc" }], take: query.limit, select: { id: true, name: true, role: true },
    });
    return rows.map(asPerson);
  },

  async listMessages(conversationId, viewerId, query) {
    const blocked = await blockedByViewer(viewerId);
    const where: Prisma.MessageWhereInput = {
      conversationId,
      ...(blocked.length > 0 ? { senderId: { notIn: blocked } } : {}),
      ...(query.after !== undefined ? { seq: { gt: BigInt(query.after) } } : query.before !== undefined ? { seq: { lt: BigInt(query.before) } } : {}),
    };
    const ascending = query.after !== undefined;
    const rows = await getPrisma().message.findMany({ where, orderBy: { seq: ascending ? "asc" : "desc" }, take: query.limit, include: messageInclude });
    return (ascending ? rows : rows.reverse()).map(toMessageDto);
  },

  async countRecentMessages(senderId, since) {
    return getPrisma().message.count({ where: { senderId, createdAt: { gte: since } } });
  },
  async hasRecentDuplicate(senderId, conversationId, body, since) {
    return (await getPrisma().message.count({ where: { senderId, conversationId, body, createdAt: { gte: since } } })) > 0;
  },
  async attachmentUsable(userId, mediaId) {
    return (await getPrisma().mediaFile.count({ where: { id: mediaId, ownerId: userId, deletedAt: null, purpose: "message", submissionId: null, messages: { none: {} } } })) > 0;
  },

  async createMessage({ id, conversationId, sender, body, attachmentId, at }) {
    return getPrisma().$transaction(async (tx) => {
      const conversation = await tx.conversation.findUniqueOrThrow({ where: { id: conversationId }, include: { members: true } });
      const row = await tx.message.create({ data: { id, conversationId, senderId: sender.id, body, attachmentId, createdAt: at }, include: messageInclude });
      await tx.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: at } });
      await tx.conversationMember.upsert({ where: { conversationId_userId: { conversationId, userId: sender.id } }, create: { conversationId, userId: sender.id, lastReadSeq: row.seq }, update: { lastReadSeq: row.seq } });
      const notify: string[] = [];
      if (conversation.kind === "DIRECT") {
        for (const member of conversation.members.filter((m) => m.userId !== sender.id)) {
          const unread = await tx.message.count({ where: { conversationId, hiddenAt: null, id: { not: id }, seq: { gt: member.lastReadSeq }, senderId: { not: member.userId } } });
          if (unread === 0) notify.push(member.userId);
        }
      }
      return { message: toMessageDto(row), notify };
    });
  },

  async notify(userIds, title, conversationId) {
    await getPrisma().notification.createMany({ data: userIds.map((ownerId) => ({ ownerId, kind: "CLASS" as const, title: title.slice(0, 200), body: "Buka percakapan untuk membaca pesan.", href: `/app/obrolan/${conversationId}` })) });
  },

  async markRead(conversationId, userId, upToSeq) {
    const prisma = getPrisma();
    const target = upToSeq !== null ? BigInt(upToSeq) : (await prisma.message.aggregate({ where: { conversationId }, _max: { seq: true } }))._max.seq ?? BigInt(0);
    await prisma.conversationMember.upsert({ where: { conversationId_userId: { conversationId, userId } }, create: { conversationId, userId, lastReadSeq: target }, update: {} });
    await prisma.conversationMember.updateMany({ where: { conversationId, userId, lastReadSeq: { lt: target } }, data: { lastReadSeq: target } });
  },

  async listBlocks(userId) {
    const rows = await getPrisma().userBlock.findMany({ where: { blockerId: userId }, orderBy: { createdAt: "desc" }, take: 200, include: { blocked: { select: { id: true, name: true, role: true } } } });
    return rows.map((r) => asPerson(r.blocked));
  },
  async addBlock(blockerId, blockedId) {
    await getPrisma().userBlock.upsert({ where: { blockerId_blockedId: { blockerId, blockedId } }, create: { blockerId, blockedId }, update: {} });
  },
  async removeBlock(blockerId, blockedId) {
    await getPrisma().userBlock.deleteMany({ where: { blockerId, blockedId } });
  },

  async setHidden(messageId, hidden, actorId, at) {
    const found = await getPrisma().message.findUnique({ where: { id: messageId }, select: { id: true } });
    if (!found) return null;
    const row = await getPrisma().message.update({ where: { id: messageId }, data: hidden ? { hiddenAt: at, hiddenById: actorId } : { hiddenAt: null, hiddenById: null }, select: { conversationId: true, seq: true } });
    return { conversationId: row.conversationId, seq: Number(row.seq) };
  },

  async purgeMessagesBefore(cutoff) {
    return getPrisma().$transaction(async (tx) => {
      const withFiles = await tx.message.findMany({ where: { createdAt: { lt: cutoff }, attachmentId: { not: null } }, select: { attachment: { select: { id: true, key: true } } } });
      const files = withFiles.flatMap((m) => (m.attachment ? [m.attachment] : []));
      if (files.length > 0) await tx.mediaFile.updateMany({ where: { id: { in: files.map((f) => f.id) }, deletedAt: null }, data: { deletedAt: new Date() } });
      const { count } = await tx.message.deleteMany({ where: { createdAt: { lt: cutoff } } });
      return { deleted: count, mediaKeys: files.map((f) => f.key) };
    });
  },
};
