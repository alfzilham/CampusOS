import { assertValidKey, clampTtl, StorageError, type StorageService, type StoredObjectInput } from "./storage-service";

/** Development and test adapter. Not durable and not for production. */
export class MemoryStorageService implements StorageService {
  readonly objects = new Map<string, StoredObjectInput>();

  async put(input: StoredObjectInput) {
    assertValidKey(input.key);
    this.objects.set(input.key, input);
  }

  async createSignedUrl(key: string, ttlSeconds: number) {
    assertValidKey(key);
    if (!this.objects.has(key)) throw new StorageError("not-found");
    return `memory://${key}?expires=${clampTtl(ttlSeconds)}`;
  }

  async remove(key: string) {
    assertValidKey(key);
    this.objects.delete(key);
  }
}
