import { describe, expect, it, vi } from "vitest";
import { createTaskControllers } from "./task-controller";
import type { TaskRepository } from "../services/task-service";
import { AppError } from "../services/app-error";

describe("task controllers", () => {
  it("rejects malformed pagination before querying the repository", async () => {
    const repository: TaskRepository = {
      listOwnedTasks: vi.fn(),
      findOwnedTask: vi.fn(),
    };
    const controllers = createTaskControllers({
      getActor: vi.fn().mockResolvedValue({ id: "user-a", role: "student" }),
      repository,
    });

    const response = await controllers.list(new Request("https://campusos.test/api/v1/tasks?page=0"));

    expect(response.status).toBe(400);
    expect(repository.listOwnedTasks).not.toHaveBeenCalled();
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_REQUEST" } });
  });

  it("requires a session before returning task data", async () => {
    const repository: TaskRepository = {
      listOwnedTasks: vi.fn(),
      findOwnedTask: vi.fn(),
    };
    const controllers = createTaskControllers({ getActor: vi.fn().mockResolvedValue(null), repository });

    const response = await controllers.list(new Request("https://campusos.test/api/v1/tasks"));

    expect(response.status).toBe(401);
    expect(repository.listOwnedTasks).not.toHaveBeenCalled();
  });

  it("preserves an OAuth insufficient-scope challenge in the API error envelope", async () => {
    const repository: TaskRepository = {
      listOwnedTasks: vi.fn(),
      findOwnedTask: vi.fn(),
    };
    const controllers = createTaskControllers({
      getActor: vi.fn().mockRejectedValue(new AppError("FORBIDDEN", 403, "Scope required.", {
        "WWW-Authenticate": 'Bearer error="insufficient_scope", scope="tasks:read"',
      })),
      repository,
    });

    const response = await controllers.list(new Request("https://campusos.test/api/v1/tasks"));

    expect(response.status).toBe(403);
    expect(response.headers.get("WWW-Authenticate")).toContain('scope="tasks:read"');
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
  });
});
