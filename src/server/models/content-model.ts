import "server-only";
import { randomUUID } from "node:crypto";
import { getPrisma } from "../db/prisma";
import type { Prisma } from "../../generated/prisma/client";
import type { AdminNewsDto, NewsCategory, NewsDto, NewsSummaryDto, ReportDto } from "./content-schema";
import type { ContentRepository } from "../services/content-service";
import { canReadMessage } from "./chat-access";

type NewsRow = { id: string; slug: string; title: string; summary: string; body: string; category: string; status: "DRAFT" | "PUBLISHED"; publishedAt: Date | null; updatedAt: Date };
const toSummary = (n: NewsRow): NewsSummaryDto => ({ id: n.id, slug: n.slug, title: n.title, summary: n.summary, category: n.category as NewsCategory, publishedAt: n.publishedAt?.toISOString() ?? null });
const toNews = (n: NewsRow): NewsDto => ({ ...toSummary(n), body: n.body });
const toAdmin = (n: NewsRow): AdminNewsDto => ({ ...toNews(n), status: n.status === "PUBLISHED" ? "published" : "draft", updatedAt: n.updatedAt.toISOString() });
const isUnique = (error: unknown) => typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

export const contentRepository: ContentRepository = {
  async listPublished(query) {
    const where: Prisma.NewsWhereInput = {
      status: "PUBLISHED",
      ...(query.category ? { category: query.category } : {}),
      ...(query.q ? { OR: [{ title: { contains: query.q, mode: "insensitive" } }, { summary: { contains: query.q, mode: "insensitive" } }] } : {}),
    };
    const [rows, total] = await Promise.all([
      getPrisma().news.findMany({ where, orderBy: [{ publishedAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit }),
      getPrisma().news.count({ where }),
    ]);
    return { items: rows.map(toSummary), total };
  },
  async findPublishedBySlug(slug) {
    const row = await getPrisma().news.findFirst({ where: { slug, status: "PUBLISHED" } });
    return row ? toNews(row) : null;
  },
  async listAdmin(query) {
    const where: Prisma.NewsWhereInput = query.status ? { status: query.status === "draft" ? "DRAFT" : "PUBLISHED" } : {};
    const [rows, total] = await Promise.all([
      getPrisma().news.findMany({ where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit }),
      getPrisma().news.count({ where }),
    ]);
    return { items: rows.map(toAdmin), total };
  },
  async findAdmin(id) {
    const row = await getPrisma().news.findUnique({ where: { id } });
    return row ? toAdmin(row) : null;
  },
  async slugExists(slug) {
    return (await getPrisma().news.count({ where: { slug } })) > 0;
  },
  async create(input, authorId) {
    try {
      return toAdmin(await getPrisma().news.create({ data: { id: randomUUID(), authorId, ...input } }));
    } catch (error) {
      if (isUnique(error)) return null;
      throw error;
    }
  },
  async update(id, patch) {
    await getPrisma().news.update({ where: { id }, data: patch });
  },
  async setPublished(id, published, at) {
    await getPrisma().news.updateMany({ where: { id }, data: { status: published ? "PUBLISHED" : "DRAFT", ...(published ? { publishedAt: at } : {}) } });
  },
  async remove(id) {
    return (await getPrisma().news.deleteMany({ where: { id } })).count === 1;
  },

  async targetLabel(type, id, reporterId) {
    if (type === "news") {
      const n = await getPrisma().news.findFirst({ where: { id, status: "PUBLISHED" }, select: { title: true } });
      return { exists: Boolean(n), label: n?.title ?? null };
    }
    if (type === "user") {
      const u = await getPrisma().user.findUnique({ where: { id }, select: { name: true } });
      return { exists: Boolean(u), label: u?.name ?? null };
    }
    if (type === "message") {
      // Only people who can read a message may report it; everyone else sees "not found".
      if (!(await canReadMessage(reporterId, id))) return { exists: false, label: null };
      const m = await getPrisma().message.findUnique({ where: { id }, select: { body: true, sender: { select: { id: true, name: true } } } });
      return { exists: Boolean(m), label: m ? `${m.sender.name}: ${m.body.slice(0, 80)}` : null, ownerId: m?.sender.id };
    }
    const media = await getPrisma().mediaFile.findFirst({ where: { id, deletedAt: null }, select: { name: true, ownerId: true, messages: { select: { id: true } }, submissionId: true } });
    if (!media) return { exists: false, label: null };
    // Reporters must be able to open the file: the owner never reports their own file, others need message or class access.
    const readable = media.ownerId !== reporterId && (await Promise.all(media.messages.map((m) => canReadMessage(reporterId, m.id)))).some(Boolean);
    return readable ? { exists: true, label: media.name, ownerId: media.ownerId } : { exists: false, label: null };
  },
  async countOpenReports(reporterId) {
    return getPrisma().report.count({ where: { reporterId, status: "OPEN" } });
  },
  async createReport(reporterId, input) {
    try {
      const row = await getPrisma().report.create({ data: { id: randomUUID(), reporterId, targetType: input.targetType, targetId: input.targetId, reason: input.reason, details: input.details ?? null }, select: { id: true } });
      return row;
    } catch (error) {
      if (isUnique(error)) return null;
      throw error;
    }
  },
  async listReports(query) {
    const where: Prisma.ReportWhereInput = query.status ? { status: query.status.toUpperCase() as "OPEN" | "RESOLVED" | "DISMISSED" } : {};
    const [rows, total] = await Promise.all([
      getPrisma().report.findMany({ where, orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (query.page - 1) * query.limit, take: query.limit, include: { reporter: { select: { id: true, name: true } } } }),
      getPrisma().report.count({ where }),
    ]);
    const newsIds = rows.filter((r) => r.targetType === "news").map((r) => r.targetId);
    const userIds = rows.filter((r) => r.targetType === "user").map((r) => r.targetId);
    const messageIds = rows.filter((r) => r.targetType === "message").map((r) => r.targetId);
    const mediaIds = rows.filter((r) => r.targetType === "media").map((r) => r.targetId);
    const [news, users, messages, files] = await Promise.all([
      newsIds.length ? getPrisma().news.findMany({ where: { id: { in: newsIds } }, select: { id: true, title: true } }) : [],
      userIds.length ? getPrisma().user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } }) : [],
      messageIds.length ? getPrisma().message.findMany({ where: { id: { in: messageIds } }, select: { id: true, body: true, hiddenAt: true, sender: { select: { name: true } } } }) : [],
      mediaIds.length ? getPrisma().mediaFile.findMany({ where: { id: { in: mediaIds } }, select: { id: true, name: true, owner: { select: { name: true } } } }) : [],
    ]);
    const labels = new Map<string, string>([
      ...news.map((n) => [n.id, n.title] as const), ...users.map((u) => [u.id, u.name] as const),
      ...messages.map((m) => [m.id, `${m.sender.name}: ${m.body.slice(0, 200)}${m.hiddenAt ? " (disembunyikan)" : ""}`] as const),
      ...files.map((f) => [f.id, `${f.name} (oleh ${f.owner.name})`] as const),
    ]);
    return {
      total,
      items: rows.map((r): ReportDto => ({
        id: r.id, targetType: r.targetType, targetId: r.targetId, reason: r.reason, details: r.details, status: r.status.toLowerCase() as ReportDto["status"],
        createdAt: r.createdAt.toISOString(), resolvedAt: r.resolvedAt?.toISOString() ?? null, resolutionNote: r.resolutionNote, reporter: r.reporter, targetLabel: labels.get(r.targetId) ?? null,
      })),
    };
  },
  async findReport(id) {
    const r = await getPrisma().report.findUnique({ where: { id }, select: { id: true, status: true, targetType: true, targetId: true } });
    return r ? { ...r, status: r.status.toLowerCase() } : null;
  },
  async resolveReport(id, status, resolvedById, note, at) {
    return (await getPrisma().report.updateMany({ where: { id, status: "OPEN" }, data: { status, resolvedById, resolvedAt: at, resolutionNote: note } })).count === 1;
  },
};
