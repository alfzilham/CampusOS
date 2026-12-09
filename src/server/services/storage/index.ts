import "server-only";
import { getServerEnv } from "../../env";
import { MemoryStorageService } from "./memory-adapter";
import { StorageError, type StorageService } from "./storage-service";
import { SupabaseStorageService } from "./supabase-adapter";

class DisabledStorageService implements StorageService {
  async put(): Promise<void> { throw new StorageError("disabled"); }
  async createSignedUrl(): Promise<string> { throw new StorageError("disabled"); }
  async remove(): Promise<void> { throw new StorageError("disabled"); }
}

let instance: StorageService | undefined;

/** Supabase when configured; memory outside production; disabled in production without keys. */
export function getStorageService(): StorageService {
  if (instance) return instance;
  const env = getServerEnv();
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    instance = new SupabaseStorageService(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, env.CAMPUSOS_STORAGE_BUCKET);
  } else if (env.NODE_ENV === "production") instance = new DisabledStorageService();
  else instance = new MemoryStorageService();
  return instance;
}
