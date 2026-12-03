export interface ApiPagination { page: number; limit: number; total: number; totalPages: number }
interface ApiSuccess<T> { data: T; meta: { requestId: string; pagination?: ApiPagination } }

export class ApiRequestError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<ApiSuccess<T>> {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store", signal });
  const body = await response.json().catch(() => null) as ApiSuccess<T> | { error?: { message?: string } } | null;
  if (!response.ok || !body || !("data" in body)) {
    const message = body && "error" in body ? body.error?.message : undefined;
    throw new ApiRequestError(response.status, message ?? "The CampusOS API request failed.");
  }
  return body;
}

export async function apiGetAllPages<T>(path: string, params: URLSearchParams, signal?: AbortSignal) {
  const items: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const query = new URLSearchParams(params);
    query.set("page", String(page));
    query.set("limit", "100");
    const result = await apiGet<T[]>(`${path}?${query}`, signal);
    if (!result.meta.pagination) throw new ApiRequestError(500, "The paginated response is missing pagination metadata.");
    items.push(...result.data);
    totalPages = result.meta.pagination.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}
