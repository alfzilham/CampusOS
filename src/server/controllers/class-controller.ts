import { classIdSchema, classListQuerySchema } from "../models/class-schema";
import type { ClassDto } from "../models/class-model";
import { AppError } from "../services/app-error";
import { getClassForActor, listClassesForActor } from "../services/class-service";
import type { ClassActor, ClassRepository } from "../services/class-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";

export interface ClassControllerDependencies {
  getActor(request: Request): Promise<ClassActor | null>;
  repository: ClassRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createClassControllers(dependencies: ClassControllerDependencies) {
  return {
    async list(request: Request) {
      try {
        const actor = await dependencies.getActor(request);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const parsed = classListQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams.entries()));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Class query parameters are invalid."));
        const result = await listClassesForActor(actor, parsed.data, dependencies.repository);
        return jsonSuccess(result.items, {
          page: parsed.data.page,
          limit: parsed.data.limit,
          total: result.total,
          totalPages: Math.ceil(result.total / parsed.data.limit),
        });
      } catch (error) { return handleError(error); }
    },

    async get(request: Request, rawId: string) {
      try {
        const actor = await dependencies.getActor(request);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const parsedId = classIdSchema.safeParse(rawId);
        if (!parsedId.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Class ID is invalid."));
        const item: ClassDto = await getClassForActor(actor, parsedId.data, dependencies.repository);
        return jsonSuccess(item);
      } catch (error) { return handleError(error); }
    },
  };
}
