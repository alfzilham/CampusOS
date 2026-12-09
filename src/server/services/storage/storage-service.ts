import { AppError } from "../app-error";

export interface StoredObjectInput {
  key: string;
  body: Uint8Array;
  contentType: string;
}

export interface StorageService {
  put(input: StoredObjectInput): Promise<void>;
  /** Short-lived URL for reading a private object. Files are never public. */
  createSignedUrl(key: string, ttlSeconds: number): Promise<string>;
  remove(key: string): Promise<void>;
}

export class StorageError extends Error {
  constructor(readonly reason: "disabled" | "not-found" | "unavailable") {
    super(`Storage failed: ${reason}`);
    this.name = "StorageError";
  }
}

export const MAX_SIGNED_URL_TTL_SECONDS = 15 * 60;

const KEY = /^[a-zA-Z0-9][a-zA-Z0-9._-]*(\/[a-zA-Z0-9][a-zA-Z0-9._-]*)*$/;

/** Keys are server-generated paths like `tasks/<userId>/<uuid>.pdf`; reject traversal and odd characters. */
export function assertValidKey(key: string): void {
  if (key.length > 300 || !KEY.test(key) || key.split("/").some((part) => part === "." || part === "..")) {
    throw new StorageError("unavailable");
  }
}

export function clampTtl(ttlSeconds: number): number {
  return Math.min(Math.max(Math.floor(ttlSeconds), 1), MAX_SIGNED_URL_TTL_SECONDS);
}

export interface UploadPolicy {
  maxBytes: number;
  allowedContentTypes: readonly string[];
}

export const DOCUMENT_UPLOAD_POLICY: UploadPolicy = {
  maxBytes: 10 * 1024 * 1024,
  allowedContentTypes: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"],
};

/** Validates size and declared type, and checks magic bytes for binary types so a renamed file is refused. */
export function validateUpload(policy: UploadPolicy, input: { contentType: string; body: Uint8Array }): void {
  if (input.body.byteLength === 0) throw new AppError("INVALID_REQUEST", 400, "Berkas kosong.");
  if (input.body.byteLength > policy.maxBytes) throw new AppError("PAYLOAD_TOO_LARGE", 413, "Berkas terlalu besar.");
  if (!policy.allowedContentTypes.includes(input.contentType)) throw new AppError("INVALID_REQUEST", 400, "Jenis berkas tidak diizinkan.");
  if (!matchesSignature(input.contentType, input.body)) throw new AppError("INVALID_REQUEST", 400, "Isi berkas tidak sesuai dengan jenisnya.");
}

function startsWith(body: Uint8Array, bytes: number[], offset = 0): boolean {
  return bytes.every((byte, index) => body[offset + index] === byte);
}

function matchesSignature(contentType: string, body: Uint8Array): boolean {
  switch (contentType) {
    case "application/pdf": return startsWith(body, [0x25, 0x50, 0x44, 0x46]);
    case "image/png": return startsWith(body, [0x89, 0x50, 0x4e, 0x47]);
    case "image/jpeg": return startsWith(body, [0xff, 0xd8, 0xff]);
    case "image/webp": return startsWith(body, [0x52, 0x49, 0x46, 0x46]) && startsWith(body, [0x57, 0x45, 0x42, 0x50], 8);
    case "text/plain": return !body.subarray(0, 1024).includes(0);
    default: return false;
  }
}
