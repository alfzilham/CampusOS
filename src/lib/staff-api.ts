"use client";
import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

interface Envelope<T> { data: T; meta?: { pagination?: { page: number; limit: number; total: number; totalPages: number } } }
export interface Result<T> { data: T; pagination?: NonNullable<Envelope<T>["meta"]>["pagination"] }

const MESSAGES: Record<number, string> = {
  401: "Sesi berakhir. Masuk kembali.",
  403: "Anda tidak memiliki akses untuk tindakan ini.",
  404: "Data tidak ditemukan.",
  429: "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
};

/** Same-origin JSON call that unwraps the `{ data, meta }` envelope and turns failures into `ApiError`. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<Result<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init.method ?? "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Tidak dapat terhubung ke server.");
  }
  const payload = (await response.json().catch(() => null)) as (Envelope<T> & { error?: { code?: string; message?: string } }) | null;
  if (!response.ok) {
    // Server messages for 409/400 are user-facing (Indonesian); others use a generic message.
    const own = response.status === 409 || response.status === 400 ? payload?.error?.message : undefined;
    throw new ApiError(response.status, payload?.error?.code ?? "ERROR", own ?? MESSAGES[response.status] ?? "Permintaan gagal. Coba lagi.");
  }
  return { data: payload?.data as T, pagination: payload?.meta?.pagination };
}

export interface ApiState<T> {
  data: T | undefined;
  pagination: Result<T>["pagination"];
  error: ApiError | null;
  loading: boolean;
  reload: () => void;
}

/** Loads `path` on mount and whenever it changes; pass `null` to skip. */
export function useApi<T>(path: string | null): ApiState<T> {
  const [state, setState] = useState<{ data?: T; pagination?: Result<T>["pagination"]; error: ApiError | null; loading: boolean }>({ error: null, loading: path !== null });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (path === null) return;
    let live = true;
    api<T>(path)
      .then((result) => { if (live) setState({ data: result.data, pagination: result.pagination, error: null, loading: false }); })
      .catch((error: ApiError) => { if (live) setState({ error, loading: false }); });
    return () => { live = false; };
  }, [path, tick]);

  return { data: state.data, pagination: state.pagination, error: state.error, loading: path !== null && state.loading, reload };
}
