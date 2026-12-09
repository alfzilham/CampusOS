import { AppError } from "./app-error";
import type { AcademicModuleDto, AcademicModuleListQuery } from "../models/academic-module-schema";
import type { AcademicModulePage } from "../models/academic-module-model";
import { isAppRole } from "../rbac";

export interface AcademicModuleActor { id: string; role: string }
export interface AcademicModuleRepository {
  listModules(offset: number, limit: number): Promise<AcademicModulePage>;
  findModule(slug: string): Promise<AcademicModuleDto | null>;
}

function assertRole(actor: AcademicModuleActor) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to view academic modules.");
  }
}

export async function listAcademicModulesForActor(
  actor: AcademicModuleActor,
  query: AcademicModuleListQuery,
  repository: AcademicModuleRepository,
) {
  assertRole(actor);
  return repository.listModules((query.page - 1) * query.limit, query.limit);
}

export async function getAcademicModuleForActor(
  actor: AcademicModuleActor,
  slug: string,
  repository: AcademicModuleRepository,
) {
  assertRole(actor);
  const academicModule = await repository.findModule(slug);
  if (!academicModule) throw new AppError("NOT_FOUND", 404, "Academic module not found.");
  return academicModule;
}
