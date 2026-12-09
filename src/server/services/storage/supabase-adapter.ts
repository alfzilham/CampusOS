import { assertValidKey, clampTtl, StorageError, type StorageService, type StoredObjectInput } from "./storage-service";

/** Supabase Storage over its REST API. Uses a private bucket and the server-side service-role key only. */
export class SupabaseStorageService implements StorageService {
  private readonly base: string;

  constructor(
    supabaseUrl: string,
    private readonly serviceRoleKey: string,
    private readonly bucket: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    this.base = `${supabaseUrl.replace(/\/$/, "")}/storage/v1`;
  }

  private async call(path: string, init: RequestInit): Promise<Response> {
    try {
      return await this.fetchImpl(`${this.base}${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${this.serviceRoleKey}`, apikey: this.serviceRoleKey, ...init.headers },
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new StorageError("unavailable");
    }
  }

  private objectPath(key: string) {
    assertValidKey(key);
    return `${this.bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }

  async put({ key, body, contentType }: StoredObjectInput) {
    const response = await this.call(`/object/${this.objectPath(key)}`, {
      method: "POST",
      headers: { "Content-Type": contentType, "x-upsert": "false" },
      body: body as BodyInit,
    });
    if (!response.ok) throw new StorageError("unavailable");
  }

  async createSignedUrl(key: string, ttlSeconds: number) {
    const response = await this.call(`/object/sign/${this.objectPath(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: clampTtl(ttlSeconds) }),
    });
    if (response.status === 404 || response.status === 400) throw new StorageError("not-found");
    if (!response.ok) throw new StorageError("unavailable");
    const payload = (await response.json().catch(() => null)) as { signedURL?: unknown } | null;
    if (typeof payload?.signedURL !== "string") throw new StorageError("unavailable");
    return `${this.base}${payload.signedURL}`;
  }

  async remove(key: string) {
    const response = await this.call(`/object/${this.objectPath(key)}`, { method: "DELETE" });
    if (!response.ok && response.status !== 404) throw new StorageError("unavailable");
  }
}
