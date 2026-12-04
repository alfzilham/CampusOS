import { AppError } from "../services/app-error";

export const MAX_JSON_BODY_BYTES = 64 * 1024;

function invalidJson() {
  return new AppError("INVALID_REQUEST", 400, "Request body must contain valid JSON.");
}

function oversizedJson() {
  return new AppError("PAYLOAD_TOO_LARGE", 413, `Request body must not exceed ${MAX_JSON_BODY_BYTES} bytes.`);
}

/** Reads a JSON request body with a byte cap before parsing or schema validation. */
export async function parseJsonBody(request: Request): Promise<unknown> {
  const length = request.headers.get("content-length");
  if (length && /^\d+$/.test(length) && Number(length) > MAX_JSON_BODY_BYTES) throw oversizedJson();
  if (!request.body) throw invalidJson();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_JSON_BODY_BYTES) {
        void reader.cancel().catch(() => undefined);
        throw oversizedJson();
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw invalidJson();
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw invalidJson();
  }
}
