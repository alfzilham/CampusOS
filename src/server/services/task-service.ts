import { AppError } from "./app-error";
import type { TaskListQuery } from "../models/task-schema";
import type { OwnedTaskPage, TaskDto } from "../models/task-model";
import type { AppRole } from "../models/user-model";
import { isAppRole } from "../rbac";

export interface TaskActor {
  id: string;
  role: AppRole;
}

export interface TaskRepository {
  listOwnedTasks(ownerId: string, query: TaskListQuery): Promise<OwnedTaskPage>;
  findOwnedTask(ownerId: string, id: string): Promise<TaskDto | null>;
}

export async function listTasksForActor(actor: TaskActor, query: TaskListQuery, repository: TaskRepository) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to view these tasks.");
  }

  return repository.listOwnedTasks(actor.id, query);
}

export async function getTaskForActor(actor: TaskActor, id: string, repository: TaskRepository) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to view this task.");
  }

  const task = await repository.findOwnedTask(actor.id, id);
  if (!task) throw new AppError("NOT_FOUND", 404, "Task not found.");
  return task;
}
