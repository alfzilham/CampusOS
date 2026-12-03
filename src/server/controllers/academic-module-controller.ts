import {
  academicModuleListQuerySchema,
  academicModuleSlugSchema,
} from "../models/academic-module-schema";
import type { AcademicModuleDto } from "../models/academic-module-schema";
import { AppError } from "../services/app-error";
import {
  getAcademicModuleForActor,
  listAcademicModulesForActor,
} from "../services/academic-module-service";
import type { AcademicModuleActor, AcademicModuleRepository } from "../services/academic-module-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";

export interface AcademicModuleControllerDependencies {
  getActor(request: Request, requiredScopes: readonly string[]): Promise<AcademicModuleActor | null>;
  repository: AcademicModuleRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createAcademicModuleControllers(dependencies: AcademicModuleControllerDependencies) {
  return {
    async list(request: Request) {
      try {
        const actor = await dependencies.getActor(request, ["academic:read"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const parsed = academicModuleListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams.entries()));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Academic module query parameters are invalid."));
        const result = await listAcademicModulesForActor(actor, parsed.data, dependencies.repository);
        return jsonSuccess(result.items, {
          page: parsed.data.page,
          limit: parsed.data.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / parsed.data.limit),
        });
      } catch (error) { return handleError(error); }
    },

    async get(request: Request, rawSlug: string) {
      try {
        const actor = await dependencies.getActor(request, ["academic:read"]);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const parsed = academicModuleSlugSchema.safeParse(rawSlug);
        if (!parsed.success) return jsonError(new AppError("NOT_FOUND", 404, "Academic module not found."));
        const academicModule: AcademicModuleDto = await getAcademicModuleForActor(actor, parsed.data, dependencies.repository);
        return jsonSuccess(academicModule);
      } catch (error) { return handleError(error); }
    },
  };
}
