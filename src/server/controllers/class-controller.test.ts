import { describe, expect, it, vi } from "vitest";
import { createClassControllers } from "./class-controller";
import type { ClassRepository } from "../services/class-service";

const actor = { id: "student-1", role: "student" as const };

interface TestResponse {
  data?: unknown;
  error?: { code?: string };
  meta?: { pagination?: { page: number; limit: number; total: number; totalPages: number } };
}

function responseJson(response: Response) { return response.json() as Promise<TestResponse>; }

describe("class controllers", () => {
  it("validates and forwards archive, term, search, and pagination filters", async () => {
    const listOwnedClasses = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const repository = { listOwnedClasses, findOwnedClass: vi.fn() } satisfies ClassRepository;
    const controllers = createClassControllers({ getActor: vi.fn().mockResolvedValue(actor), repository });

    const response = await controllers.list(new Request("http://local/api/v1/classes?termId=2026-1&archived=true&page=2&limit=5&q=logic"));
    const body = await responseJson(response);

    expect(response.status).toBe(200);
    expect(listOwnedClasses).toHaveBeenCalledWith(actor.id, { termId: "2026-1", archived: true, page: 2, limit: 5, q: "logic" });
    expect(body.meta?.pagination).toEqual({ page: 2, limit: 5, total: 0, totalPages: 0 });
  });

  it("rejects invalid archive filters before querying the repository", async () => {
    const repository = { listOwnedClasses: vi.fn(), findOwnedClass: vi.fn() } satisfies ClassRepository;
    const controllers = createClassControllers({ getActor: vi.fn().mockResolvedValue(actor), repository });

    const response = await controllers.list(new Request("http://local/api/v1/classes?archived=yes"));
    const body = await responseJson(response);

    expect(response.status).toBe(400);
    expect(body.error?.code).toBe("INVALID_REQUEST");
    expect(repository.listOwnedClasses).not.toHaveBeenCalled();
  });

  it("returns a 404 when an owner-scoped class cannot be found", async () => {
    const repository = { listOwnedClasses: vi.fn(), findOwnedClass: vi.fn().mockResolvedValue(null) } satisfies ClassRepository;
    const controllers = createClassControllers({ getActor: vi.fn().mockResolvedValue(actor), repository });

    const response = await controllers.get(new Request("http://local/api/v1/classes/foreign"), "foreign");
    const body = await responseJson(response);

    expect(response.status).toBe(404);
    expect(body.error?.code).toBe("NOT_FOUND");
    expect(repository.findOwnedClass).toHaveBeenCalledWith(actor.id, "foreign");
  });
});
