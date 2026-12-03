import { describe, expect, it, vi } from "vitest";
import { createScheduleControllers } from "./schedule-controller";
import type { ScheduleRepository } from "../services/schedule-service";

const actor = { id: "student-1", role: "student" as const };

interface TestResponse {
  error?: { code?: string };
  meta?: { pagination?: { page: number; limit: number; total: number; totalPages: number } };
}

function responseJson(response: Response) { return response.json() as Promise<TestResponse>; }

describe("schedule controllers", () => {
  it("returns a paginated course list for a valid owned term", async () => {
    const listCourses = vi.fn().mockResolvedValue({ items: [{ id: "if101" }], total: 1 });
    const repository = { listTerms: vi.fn(), listCourses, listEvents: vi.fn() } satisfies ScheduleRepository;
    const controllers = createScheduleControllers({ getActor: vi.fn().mockResolvedValue(actor), repository });

    const response = await controllers.courses(new Request("http://local/api/v1/schedule/courses?termId=2026-1&page=2&limit=5&q=logic"));
    const body = await responseJson(response);

    expect(response.status).toBe(200);
    expect(listCourses).toHaveBeenCalledWith(actor.id, { termId: "2026-1", page: 2, limit: 5, q: "logic" });
    expect(body.meta?.pagination).toEqual({ page: 2, limit: 5, total: 1, totalPages: 1 });
  });

  it("rejects invalid schedule ranges before calling the repository", async () => {
    const repository = { listTerms: vi.fn(), listCourses: vi.fn(), listEvents: vi.fn() } satisfies ScheduleRepository;
    const controllers = createScheduleControllers({ getActor: vi.fn().mockResolvedValue(actor), repository });

    const response = await controllers.events(new Request("http://local/api/v1/schedule/events?from=2026-12-01T00:00:00Z&to=2026-11-30T00:00:00Z"));
    const body = await responseJson(response);

    expect(response.status).toBe(400);
    expect(body.error?.code).toBe("INVALID_REQUEST");
    expect(repository.listEvents).not.toHaveBeenCalled();
  });

  it("returns an unauthenticated envelope when no actor is present", async () => {
    const repository = { listTerms: vi.fn(), listCourses: vi.fn(), listEvents: vi.fn() } satisfies ScheduleRepository;
    const controllers = createScheduleControllers({ getActor: vi.fn().mockResolvedValue(null), repository });

    const response = await controllers.terms(new Request("http://local/api/v1/schedule/terms"));
    const body = await responseJson(response);

    expect(response.status).toBe(401);
    expect(body.error?.code).toBe("UNAUTHENTICATED");
  });
});
