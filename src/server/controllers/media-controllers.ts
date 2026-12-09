import { mediaIdSchema, mediaListQuerySchema, mediaPurposeSchema } from "../models/media-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/media-service";
import type { MediaActor, MediaDependencies } from "../services/media-service";
import { MEDIA_UPLOAD_POLICY } from "../services/media-service";
import { createHandler, type HandlerDeps } from "../http/handler";

function id(params: Record<string, string>) {
  const parsed = mediaIdSchema.safeParse(params.mediaId);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

/** Multipart overhead allowance on top of the file limit. */
const BODY_SLACK = 64 * 1024;

async function readUpload(request: Request) {
  const length = request.headers.get("content-length");
  if (length && /^\d+$/.test(length) && Number(length) > MEDIA_UPLOAD_POLICY.maxBytes + BODY_SLACK) throw new AppError("PAYLOAD_TOO_LARGE", 413, "Berkas terlalu besar.");
  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) throw new AppError("INVALID_REQUEST", 400, "Gunakan multipart/form-data.");
  let form: FormData;
  try { form = await request.formData(); } catch { throw new AppError("INVALID_REQUEST", 400, "Isi permintaan tidak valid."); }
  const file = form.get("file");
  if (!(file instanceof File)) throw new AppError("INVALID_REQUEST", 400, "Berkas wajib disertakan.");
  if (file.size > MEDIA_UPLOAD_POLICY.maxBytes) throw new AppError("PAYLOAD_TOO_LARGE", 413, "Berkas terlalu besar.");
  const purpose = mediaPurposeSchema.safeParse(form.get("purpose") ?? "general");
  if (!purpose.success) throw new AppError("INVALID_REQUEST", 400, "Tujuan berkas tidak valid.");
  return { name: file.name, contentType: file.type, body: new Uint8Array(await file.arrayBuffer()), purpose: purpose.data };
}

export function createMediaControllers(http: HandlerDeps<MediaActor>, deps: MediaDependencies, enabled: () => boolean = () => true) {
  const gate = () => { if (!enabled()) throw new AppError("NOT_FOUND", 404, "Fitur media belum tersedia."); };
  return {
    list: createHandler(http, { scopes: ["academic:read"], query: mediaListQuerySchema, paginated: true, run: ({ actor, query }) => { gate(); return service.listOwnMedia(actor, query, deps); } }),
    upload: createHandler(http, { scopes: ["academic:write"], mutation: true, run: async ({ actor, request }) => { gate(); return service.uploadMedia(actor, await readUpload(request), deps); } }),
    url: createHandler(http, { scopes: ["academic:read"], run: ({ actor, params }) => { gate(); return service.getMediaUrl(actor, id(params), deps); } }),
    remove: createHandler(http, { scopes: ["academic:write"], mutation: true, run: ({ actor, params }) => { gate(); return service.deleteOwnMedia(actor, id(params), deps); } }),
  };
}
