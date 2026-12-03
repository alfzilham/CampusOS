import "server-only";
import { getAuthenticatedProfile } from "../services/auth-service";
import { findOwnedTask, listOwnedTasks } from "../models/task-model";
import { createTaskControllers } from "./task-controller";

export const taskControllers = createTaskControllers({
  getActor: (request) => getAuthenticatedProfile(request, ["tasks:read"]),
  repository: { listOwnedTasks, findOwnedTask },
});
