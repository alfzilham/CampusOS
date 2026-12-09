import "server-only";
import type { Prisma } from "../../generated/prisma/client";
import { getPrisma } from "../db/prisma";
import { canAccessConversation } from "./chat-access";
import type { MediaDto, MediaPurpose } from "./media-schema";
import type { MediaRepository } from "../services/media-service";

type Row = { id: string; name: string; contentType: string; size: number; purpose: string; createdAt: Date };
export const toMediaDto = (m: Row): MediaDto => ({ id: m.id, name: m.name, contentType: m.contentType, size: m.size, purpose: m.purpose as MediaPurpose, createdAt: m.createdAt.toISOString() });

export const mediaRepository: MediaRepository = {
  async countActive(ownerId) {
    return getPrisma().mediaFile.count({ where: { ownerId, deletedAt: null } });
  },
  async countUploadsSince(ownerId, since) {
    return getPrisma().mediaFile.count({ where: { ownerId, createdAt: { gte: since } } });
  },
  async create(input) {
    return toMediaDto(await getPrisma().mediaFile.create({ data: input }));
  },
  async list(ownerId, query) {
    const where: Prisma.MediaFileWhereInput = { ownerId, deletedAt: null, ...(query.purpose ? { purpose: query.purpose } : {}), ...(query.q ? { name: { contains: query.q, mode: "insensitive" } } : {}) };
    const [rows, total] = await Promise.all([
      getPrisma().mediaFile.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit }),
      getPrisma().mediaFile.count({ where }),
    ]);
    return { items: rows.map(toMediaDto), total };
  },
  async find(id) {
    const row = await getPrisma().mediaFile.findUnique({ where: { id } });
    return row ? { id: row.id, ownerId: row.ownerId, key: row.key, name: row.name, contentType: row.contentType, size: row.size, purpose: row.purpose as MediaPurpose, deletedAt: row.deletedAt, attachedToSubmission: row.submissionId !== null } : null;
  },
  async canRead(userId, role, mediaId) {
    const prisma = getPrisma();
    // Lecturer of the class the submission belongs to (admins manage any class).
    const asLecturer = await prisma.mediaFile.count({
      where: { id: mediaId, submission: { assignment: { offering: role === "admin" ? {} : { lecturerId: userId } } } },
    });
    if (asLecturer > 0) return true;
    // Participants of the conversation the file was sent in, unless a moderator hid that message.
    const sent = await prisma.message.findMany({ where: { attachmentId: mediaId, hiddenAt: null }, select: { conversationId: true }, take: 5 });
    for (const message of sent) if (await canAccessConversation(message.conversationId, userId)) return true;
    if (role === "admin") return (await prisma.report.count({ where: { targetType: "media", targetId: mediaId, status: "OPEN" } })) > 0;
    return false;
  },
  async markDeleted(id, at) {
    await getPrisma().mediaFile.updateMany({ where: { id, deletedAt: null }, data: { deletedAt: at, submissionId: null } });
  },
};
