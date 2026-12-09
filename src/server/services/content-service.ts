import type { AdminNewsDto, AdminNewsQuery, NewsCreate, NewsDto, NewsListQuery, NewsPatch, NewsSummaryDto, ReportCreate, ReportDto, ReportQuery, ReportResolve } from "../models/content-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";

export interface ContentActor { id: string; role: AppRole }

/** Max open reports a person may have at once, to blunt report flooding. */
export const MAX_OPEN_REPORTS_PER_USER = 20;

export interface ContentRepository {
  listPublished(query: NewsListQuery): Promise<{ items: NewsSummaryDto[]; total: number }>;
  findPublishedBySlug(slug: string): Promise<NewsDto | null>;
  listAdmin(query: AdminNewsQuery): Promise<{ items: AdminNewsDto[]; total: number }>;
  findAdmin(id: string): Promise<AdminNewsDto | null>;
  slugExists(slug: string): Promise<boolean>;
  create(input: NewsCreate & { slug: string }, authorId: string): Promise<AdminNewsDto | null>;
  update(id: string, patch: NewsPatch): Promise<void>;
  setPublished(id: string, published: boolean, at: Date): Promise<void>;
  remove(id: string): Promise<boolean>;

  /** `ownerId` is the author of a message or file, so people cannot report their own content. */
  targetLabel(type: string, id: string, reporterId: string): Promise<{ exists: boolean; label: string | null; ownerId?: string }>;
  countOpenReports(reporterId: string): Promise<number>;
  createReport(reporterId: string, input: ReportCreate): Promise<{ id: string } | null>;
  listReports(query: ReportQuery): Promise<{ items: ReportDto[]; total: number }>;
  findReport(id: string): Promise<{ id: string; status: string; targetType: string; targetId: string } | null>;
  resolveReport(id: string, status: "RESOLVED" | "DISMISSED", resolvedById: string, note: string | null, at: Date): Promise<boolean>;
}

export interface ContentDependencies {
  repository: ContentRepository;
  audit(event: AuditEventInput): Promise<void>;
  /** Takedown hooks for content owned by other features (chat messages, media files). */
  hideMessage?(actor: ContentActor, messageId: string): Promise<void>;
  removeMedia?(actor: ContentActor, mediaId: string): Promise<void>;
  now?: () => Date;
}

const clock = (d: ContentDependencies) => d.now?.() ?? new Date();

export function slugify(title: string): string {
  const base = title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/g, "");
  return base || "berita";
}

// ---- Reading (all authenticated roles)
export const listNews = (_a: ContentActor, query: NewsListQuery, deps: ContentDependencies) => deps.repository.listPublished(query);

export async function getNews(_a: ContentActor, slug: string, deps: ContentDependencies) {
  const found = await deps.repository.findPublishedBySlug(slug);
  // Drafts are indistinguishable from missing articles.
  if (!found) throw new AppError("NOT_FOUND", 404, "Berita tidak ditemukan.");
  return found;
}

// ---- CMS (admins)
export async function listAdminNews(actor: ContentActor, query: AdminNewsQuery, deps: ContentDependencies) {
  requirePermission(actor, "news:manage");
  return deps.repository.listAdmin(query);
}

export async function getAdminNews(actor: ContentActor, id: string, deps: ContentDependencies) {
  requirePermission(actor, "news:manage");
  const found = await deps.repository.findAdmin(id);
  if (!found) throw new AppError("NOT_FOUND", 404, "Berita tidak ditemukan.");
  return found;
}

export async function createNews(actor: ContentActor, input: NewsCreate, deps: ContentDependencies) {
  requirePermission(actor, "news:manage");
  const base = slugify(input.title);
  for (let attempt = 1; attempt <= 20; attempt++) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`;
    if (await deps.repository.slugExists(slug)) continue;
    const created = await deps.repository.create({ ...input, slug }, actor.id);
    if (!created) continue; // lost a race on the slug; try the next one
    await deps.audit({ actor, action: "news.created", targetType: "news", targetId: created.id });
    return created;
  }
  throw new AppError("CONFLICT", 409, "Judul terlalu sering dipakai; ubah judul.");
}

export async function updateNews(actor: ContentActor, id: string, patch: NewsPatch, deps: ContentDependencies) {
  const current = await getAdminNews(actor, id, deps);
  await deps.repository.update(id, patch);
  await deps.audit({ actor, action: "news.updated", targetType: "news", targetId: id, metadata: { fields: Object.keys(patch), status: current.status } });
  return getAdminNews(actor, id, deps);
}

export async function publishNews(actor: ContentActor, id: string, published: boolean, deps: ContentDependencies) {
  const current = await getAdminNews(actor, id, deps);
  if ((current.status === "published") !== published) {
    await deps.repository.setPublished(id, published, clock(deps));
    await deps.audit({ actor, action: published ? "news.published" : "news.unpublished", targetType: "news", targetId: id });
  }
  return getAdminNews(actor, id, deps);
}

export async function deleteNews(actor: ContentActor, id: string, deps: ContentDependencies) {
  requirePermission(actor, "news:manage");
  if (!(await deps.repository.remove(id))) throw new AppError("NOT_FOUND", 404, "Berita tidak ditemukan.");
  await deps.audit({ actor, action: "news.deleted", targetType: "news", targetId: id });
  return { id, deleted: true };
}

// ---- Reports
export async function fileReport(actor: ContentActor, input: ReportCreate, deps: ContentDependencies) {
  const target = await deps.repository.targetLabel(input.targetType, input.targetId, actor.id);
  if (!target.exists) throw new AppError("NOT_FOUND", 404, "Konten yang dilaporkan tidak ditemukan.");
  if (target.ownerId === actor.id) throw new AppError("INVALID_REQUEST", 400, "Anda tidak dapat melaporkan konten Anda sendiri.");
  if (input.targetType === "user" && input.targetId === actor.id) throw new AppError("INVALID_REQUEST", 400, "Anda tidak dapat melaporkan diri sendiri.");
  if ((await deps.repository.countOpenReports(actor.id)) >= MAX_OPEN_REPORTS_PER_USER) throw new AppError("CONFLICT", 409, "Terlalu banyak laporan yang belum ditangani.");
  const created = await deps.repository.createReport(actor.id, input);
  // Reporting the same item twice is a no-op, not an error, so it cannot be used to probe content.
  return { id: created?.id ?? null, duplicate: created === null };
}

export async function listReports(actor: ContentActor, query: ReportQuery, deps: ContentDependencies) {
  requirePermission(actor, "moderation:manage");
  return deps.repository.listReports(query);
}

export async function resolveReport(actor: ContentActor, id: string, input: ReportResolve, deps: ContentDependencies) {
  requirePermission(actor, "moderation:manage");
  const report = await deps.repository.findReport(id);
  if (!report) throw new AppError("NOT_FOUND", 404, "Laporan tidak ditemukan.");
  if (report.status !== "open") throw new AppError("CONFLICT", 409, "Laporan sudah ditangani.");
  if (input.action === "takedown") {
    if (report.targetType === "news") {
      await deps.repository.setPublished(report.targetId, false, clock(deps));
      await deps.audit({ actor, action: "news.unpublished", targetType: "news", targetId: report.targetId, metadata: { reportId: id } });
    } else if (report.targetType === "message" && deps.hideMessage) {
      await deps.hideMessage(actor, report.targetId);
    } else if (report.targetType === "media" && deps.removeMedia) {
      await deps.removeMedia(actor, report.targetId);
    } else {
      throw new AppError("INVALID_REQUEST", 400, "Penurunan konten tidak tersedia untuk jenis laporan ini.");
    }
  }
  const status = input.action === "dismiss" ? "DISMISSED" : "RESOLVED";
  if (!(await deps.repository.resolveReport(id, status, actor.id, input.note ?? null, clock(deps)))) throw new AppError("CONFLICT", 409, "Laporan sudah ditangani.");
  await deps.audit({ actor, action: `report.${input.action}`, targetType: report.targetType, targetId: report.targetId, metadata: { reportId: id } });
  return { id, status: status.toLowerCase() };
}
