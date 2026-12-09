import { describe, expect, it, vi } from "vitest";
import { AppError } from "./app-error";
import { getScheduleEvents } from "./schedule-service";
import type { ScheduleRepository } from "./schedule-service";
import type { ScheduleEventQuery } from "../models/schedule-schema";

const query: ScheduleEventQuery = {
  from: new Date("2026-11-30T00:00:00+07:00"),
  to: new Date("2026-12-07T00:00:00+07:00"),
  page: 1,
  limit: 20,
};

describe("schedule service", () => {
  it("scopes schedule event reads to the authenticated actor", async () => {
    const listEvents = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const repository = { listTerms: vi.fn(), listCourses: vi.fn(), listEvents } satisfies ScheduleRepository;

    await getScheduleEvents({ id: "student-1", role: "student" }, query, repository);

    expect(listEvents).toHaveBeenCalledWith("student-1", query);
  });

  it("allows an assistant to read only its own schedule", async () => {
    const listEvents = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const repository = { listTerms: vi.fn(), listCourses: vi.fn(), listEvents } satisfies ScheduleRepository;

    await getScheduleEvents({ id: "assistant-1", role: "assistant" }, query, repository);

    expect(listEvents).toHaveBeenCalledWith("assistant-1", query);
  });

  it("rejects unsupported runtime roles", async () => {
    const repository = { listTerms: vi.fn(), listCourses: vi.fn(), listEvents: vi.fn() } satisfies ScheduleRepository;
    await expect(getScheduleEvents({ id: "ghost-1", role: "ghost" as never } as never, query, repository))
      .rejects.toMatchObject({ status: 403, code: "FORBIDDEN" } satisfies Partial<AppError>);
    expect(repository.listEvents).not.toHaveBeenCalled();
  });
});
