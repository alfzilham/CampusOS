import { describe, expect, it, vi } from "vitest";
import { getTaskForActor, listTasksForActor, type TaskRepository } from "./task-service";

const task = {
  id: "task-1", courseId: "if101", title: "Latihan", instructions: "Soal", category: "Tugas",
  points: 20, postedAt: "2026-12-01T00:00:00.000Z", dueAt: null, status: "assigned" as const,
  allowLate: false, source: "Classroom (demo)",
};

describe("task service", () => {
  it("always asks the repository for the signed-in user's tasks", async () => {
    const repository: TaskRepository = {
      listOwnedTasks: vi.fn().mockResolvedValue({ items: [task], total: 1 }),
      findOwnedTask: vi.fn(),
    };

    await listTasksForActor({ id: "user-a", role: "student" }, { page: 1, limit: 20 }, repository);

    expect(repository.listOwnedTasks).toHaveBeenCalledWith("user-a", { page: 1, limit: 20 });
  });

  it("does not reveal a task outside the actor's ownership scope", async () => {
    const repository: TaskRepository = {
      listOwnedTasks: vi.fn(),
      findOwnedTask: vi.fn().mockResolvedValue(null),
    };

    await expect(getTaskForActor({ id: "user-a", role: "student" }, "task-b", repository))
      .rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
    expect(repository.findOwnedTask).toHaveBeenCalledWith("user-a", "task-b");
  });
});
