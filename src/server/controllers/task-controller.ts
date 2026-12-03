import { taskIdSchema, taskListQuerySchema } from "../models/task-schema";
import type { TaskDto } from "../models/task-model";
import type { AppRole } from "../models/user-model";
import { AppError } from "../services/app-error";
import { getTaskForActor, listTasksForActor } from "../services/task-service";
import type { TaskRepository } from "../services/task-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";

export interface ControllerActor { id: string; role: AppRole }

export interface TaskControllerDependencies {
  getActor(request: Request): Promise<ControllerActor | null>;
  repository: TaskRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createTaskControllers(dependencies: TaskControllerDependencies) {
  return {
    async list(request: Request) {
      try {
        const actor = await dependencies.getActor(request);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));

        const url = new URL(request.url);
        const parsed = taskListQuerySchema.safeParse({
          page: url.searchParams.get("page") ?? undefined,
          limit: url.searchParams.get("limit") ?? undefined,
          status: url.searchParams.get("status") ?? undefined,
          dueFrom: url.searchParams.get("dueFrom") ?? undefined,
          dueTo: url.searchParams.get("dueTo") ?? undefined,
        });
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Task query parameters are invalid."));

        const page = await listTasksForActor(actor, parsed.data, dependencies.repository);
        return jsonSuccess(page.items, {
          page: parsed.data.page,
          limit: parsed.data.limit,
          total: page.total,
          totalPages: Math.ceil(page.total / parsed.data.limit),
        });
      } catch (error) { return handleError(error); }
    },

    async get(request: Request, rawId: string) {
      try {
        const actor = await dependencies.getActor(request);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));

        const parsedId = taskIdSchema.safeParse(rawId);
        if (!parsedId.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Task ID is invalid."));

        const task: TaskDto = await getTaskForActor(actor, parsedId.data, dependencies.repository);
        return jsonSuccess(task);
      } catch (error) { return handleError(error); }
    },
  };
}
