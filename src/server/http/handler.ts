import type { ZodType } from "zod";
import { AppError } from "../services/app-error";
import { internalError, jsonError, jsonSuccess, type PaginationMeta } from "./api-response";
import { parseJsonBody } from "./parse-json-body";

export interface HandlerDeps<Actor> {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<Actor | null>;
  assertMutationOrigin(request: Request): void;
}

export interface Paged<T> { items: T[]; total: number }

interface Options<Actor, Q, B, R> {
  /** OAuth scopes required for bearer tokens. Cookie sessions are not scope-limited. Use a scope that no token carries for web-only endpoints. */
  scopes: readonly string[];
  /** Mutations require a same-origin Origin header for cookie sessions. */
  mutation?: boolean;
  query?: ZodType<Q>;
  body?: ZodType<B>;
  /** Read the body as plain text (for CSV uploads) up to this many bytes instead of parsing JSON. */
  text?: { maxBytes: number };
  /** When true, `run` returns a ready `Response` (for downloads). */
  rawResponse?: boolean;
  run(ctx: { actor: Actor; query: Q; body: B; params: Record<string, string>; request: Request; text: string }): Promise<R | Paged<R>>;
  /** When set the result must be `{ items, total }` and pagination metadata is added using the parsed `page` and `limit`. */
  paginated?: boolean;
}

/**
 * Builds a request handler with consistent behaviour: authentication, origin check, body/query validation and error mapping.
 * Authorization decisions stay in services; this only wires HTTP.
 */
export function createHandler<Actor, Q = undefined, B = undefined, R = unknown>(deps: HandlerDeps<Actor>, options: Options<Actor, Q, B, R>) {
  return async (request: Request, params: Record<string, string> = {}): Promise<Response> => {
    try {
      if (options.mutation) deps.assertMutationOrigin(request);
      const actor = await deps.getActor(request, options.scopes);
      if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));

      let query = undefined as Q;
      if (options.query) {
        const parsed = options.query.safeParse(Object.fromEntries(new URL(request.url).searchParams.entries()));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Query parameters are invalid."));
        query = parsed.data;
      }
      let text = "";
      if (options.text) text = await readLimitedText(request, options.text.maxBytes);
      let body = undefined as B;
      if (options.body) {
        const parsed = options.body.safeParse(await parseJsonBody(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Request body is invalid."));
        body = parsed.data;
      }

      const result = await options.run({ actor, query, body, params, request, text });
      if (options.rawResponse) return result as unknown as Response;
      if (options.paginated) {
        const { items, total } = result as Paged<R>;
        const { page, limit } = query as unknown as { page: number; limit: number };
        const meta: PaginationMeta = { page, limit, total, totalPages: Math.ceil(total / limit) };
        return jsonSuccess(items, meta);
      }
      return jsonSuccess(result);
    } catch (error) {
      if (error instanceof AppError) return jsonError(error);
      return internalError();
    }
  };
}

async function readLimitedText(request: Request, maxBytes: number): Promise<string> {
  const length = request.headers.get("content-length");
  if (length && /^\d+$/.test(length) && Number(length) > maxBytes) throw new AppError("PAYLOAD_TOO_LARGE", 413, "File terlalu besar.");
  if (!request.body) throw new AppError("INVALID_REQUEST", 400, "Isi file kosong.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { void reader.cancel().catch(() => undefined); throw new AppError("PAYLOAD_TOO_LARGE", 413, "File terlalu besar."); }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

/** Next.js route adapter for dynamic segments: `export const GET = withApiLogging(path, "GET", routeWith(handler, "id"))`. */
export function routeWith(handler: (request: Request, params: Record<string, string>) => Promise<Response>, ...names: string[]) {
  return async (request: Request, context: { params: Promise<Record<string, string>> }) => {
    const raw = await context.params;
    const params: Record<string, string> = {};
    for (const name of names) params[name] = raw[name] ?? "";
    return handler(request, params);
  };
}
