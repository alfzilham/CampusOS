import { AppError } from "./app-error";
import type { AppRole } from "../models/user-model";
import type { ClassDto, ClassPage } from "../models/class-model";
import type { ClassListQuery } from "../models/class-schema";
import { isAppRole } from "../rbac";

export interface ClassActor { id: string; role: AppRole }
export interface ClassRepository {
  listOwnedClasses(ownerId: string, query: ClassListQuery): Promise<ClassPage>;
  findOwnedClass(ownerId: string, id: string): Promise<ClassDto | null>;
}

function assertClassRole(actor: ClassActor) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to view these classes.");
  }
}

export async function listClassesForActor(actor: ClassActor, query: ClassListQuery, repository: ClassRepository) {
  assertClassRole(actor);
  return repository.listOwnedClasses(actor.id, query);
}

export async function getClassForActor(actor: ClassActor, id: string, repository: ClassRepository) {
  assertClassRole(actor);
  const item = await repository.findOwnedClass(actor.id, id);
  if (!item) throw new AppError("NOT_FOUND", 404, "Class not found.");
  return item;
}
