import { randomUUID } from "node:crypto";
import type { MediaDto, MediaListQuery, MediaPurpose } from "../models/media-schema";
import { requirePermission, type AppRole } from "../rbac";
import { AppError } from "./app-error";
import type { AuditEventInput } from "./audit-service";
import { StorageError, validateUpload, type StorageService, type UploadPolicy } from "./storage/storage-service";

export interface MediaActor { id: string; role: AppRole }

/** Vercel functions accept request bodies up to 4.5 MB, so uploads stay below that. */
export const MEDIA_UPLOAD_POLICY: UploadPolicy = {
  maxBytes: 4 * 1024 * 1024,
  allowedContentTypes: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"],
};
export const MAX_FILES_PER_USER = 50;
export const MAX_UPLOADS_PER_MINUTE = 10;
export const MEDIA_URL_TTL_SECONDS = 300;

const EXTENSIONS: Record<string, string> = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "text/plain": "txt" };

export interface MediaRecord { id: string; ownerId: string; key: string; name: string; contentType: string; size: number; purpose: MediaPurpose; deletedAt: Date | null; attachedToSubmission: boolean }

export interface MediaRepository {
  countActive(ownerId: string): Promise<number>;
  countUploadsSince(ownerId: string, since: Date): Promise<number>;
  create(input: { id: string; ownerId: string; key: string; name: string; contentType: string; size: number; purpose: MediaPurpose }): Promise<MediaDto>;
  list(ownerId: string, query: MediaListQuery): Promise<{ items: MediaDto[]; total: number }>;
  find(id: string): Promise<MediaRecord | null>;
  /** Access beyond ownership: the lecturer of a submitted assignment, participants of a message, or an admin with an open report. */
  canRead(userId: string, role: AppRole, mediaId: string): Promise<boolean>;
  markDeleted(id: string, at: Date): Promise<void>;
}

export interface MediaDependencies { repository: MediaRepository; storage: StorageService; audit(event: AuditEventInput): Promise<void>; now?: () => Date }

const clock = (d: MediaDependencies) => d.now?.() ?? new Date();
const notFound = () => new AppError("NOT_FOUND", 404, "Berkas tidak ditemukan.");

export function sanitizeFileName(raw: string): string {
  const base = raw.replace(/[\u0000-\u001f\u007f]/g, "").split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[<>:"|?*]/g, "_").trim().slice(0, 120);
  return cleaned || "berkas";
}

export interface UploadInput { name: string; contentType: string; body: Uint8Array; purpose: MediaPurpose }

export async function uploadMedia(actor: MediaActor, input: UploadInput, deps: MediaDependencies): Promise<MediaDto> {
  requirePermission(actor, "self:read");
  validateUpload(MEDIA_UPLOAD_POLICY, input);
  const now = clock(deps);
  if ((await deps.repository.countUploadsSince(actor.id, new Date(now.getTime() - 60_000))) >= MAX_UPLOADS_PER_MINUTE) {
    throw new AppError("RATE_LIMITED", 429, "Terlalu banyak unggahan. Coba lagi sebentar lagi.", { "Retry-After": "60" });
  }
  if ((await deps.repository.countActive(actor.id)) >= MAX_FILES_PER_USER) {
    throw new AppError("CONFLICT", 409, `Batas ${MAX_FILES_PER_USER} berkas tercapai. Hapus berkas lama terlebih dahulu.`);
  }
  const id = randomUUID();
  const key = `media/${actor.id}/${id}.${EXTENSIONS[input.contentType]}`;
  try {
    await deps.storage.put({ key, body: input.body, contentType: input.contentType });
  } catch (error) {
    if (error instanceof StorageError) throw new AppError("SERVICE_UNAVAILABLE", 503, "Penyimpanan berkas belum tersedia.");
    throw error;
  }
  try {
    return await deps.repository.create({ id, ownerId: actor.id, key, name: sanitizeFileName(input.name), contentType: input.contentType, size: input.body.byteLength, purpose: input.purpose });
  } catch (error) {
    await deps.storage.remove(key).catch(() => undefined);
    throw error;
  }
}

export async function listOwnMedia(actor: MediaActor, query: MediaListQuery, deps: MediaDependencies) {
  requirePermission(actor, "self:read");
  return deps.repository.list(actor.id, query);
}

async function readable(actor: MediaActor, id: string, deps: MediaDependencies) {
  const record = await deps.repository.find(id);
  if (!record || record.deletedAt) throw notFound();
  if (record.ownerId !== actor.id && !(await deps.repository.canRead(actor.id, actor.role, id))) throw notFound();
  return record;
}

export async function getMediaUrl(actor: MediaActor, id: string, deps: MediaDependencies) {
  requirePermission(actor, "self:read");
  const record = await readable(actor, id, deps);
  try {
    const url = await deps.storage.createSignedUrl(record.key, MEDIA_URL_TTL_SECONDS);
    if (record.ownerId !== actor.id) await deps.audit({ actor, action: "media.viewed", targetType: "media", targetId: id });
    return { url, expiresAt: new Date(clock(deps).getTime() + MEDIA_URL_TTL_SECONDS * 1000).toISOString(), name: record.name, contentType: record.contentType, size: record.size };
  } catch (error) {
    if (error instanceof StorageError) throw error.reason === "not-found" ? notFound() : new AppError("SERVICE_UNAVAILABLE", 503, "Penyimpanan berkas belum tersedia.");
    throw error;
  }
}

export async function deleteOwnMedia(actor: MediaActor, id: string, deps: MediaDependencies) {
  requirePermission(actor, "self:read");
  const record = await deps.repository.find(id);
  if (!record || record.deletedAt || record.ownerId !== actor.id) throw notFound();
  if (record.attachedToSubmission) throw new AppError("CONFLICT", 409, "Berkas ini terlampir pada pengumpulan tugas dan tidak dapat dihapus.");
  await deps.repository.markDeleted(id, clock(deps));
  await deps.storage.remove(record.key).catch(() => undefined);
}

/** Takedown by a moderator: removes the file from storage and marks it deleted. */
export async function takedownMedia(actor: MediaActor, id: string, deps: MediaDependencies) {
  requirePermission(actor, "moderation:manage");
  const record = await deps.repository.find(id);
  if (!record) throw notFound();
  if (!record.deletedAt) await deps.repository.markDeleted(id, clock(deps));
  await deps.storage.remove(record.key).catch(() => undefined);
  await deps.audit({ actor, action: "media.removed", targetType: "media", targetId: id });
}
