import { AppError } from "../services/app-error";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function jsonSuccess<T>(data: T, pagination?: PaginationMeta) {
  return Response.json(
    { data, meta: { requestId: crypto.randomUUID(), ...(pagination ? { pagination } : {}) } },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export function jsonError(error: AppError) {
  const headers = new Headers(error.headers);
  headers.set("Cache-Control", "no-store");
  return Response.json(
    { error: { code: error.code, message: error.message }, meta: { requestId: crypto.randomUUID() } },
    { status: error.status, headers },
  );
}

export function internalError() {
  return jsonError(new AppError("INTERNAL_ERROR", 500, "The request could not be completed."));
}
