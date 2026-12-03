import { z } from "zod";
import { scheduleCourseQuerySchema, scheduleEventQuerySchema } from "../models/schedule-schema";
import { AppError } from "../services/app-error";
import { getScheduleCourses, getScheduleEvents, getScheduleTerms } from "../services/schedule-service";
import type { ScheduleRepository, ScheduleActor } from "../services/schedule-service";
import { internalError, jsonError, jsonSuccess } from "../http/api-response";

const termQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
});

export interface ScheduleControllerDependencies {
  getActor(request: Request): Promise<ScheduleActor | null>;
  repository: ScheduleRepository;
}

function handleError(error: unknown) {
  if (error instanceof AppError) return jsonError(error);
  return internalError();
}

export function createScheduleControllers(dependencies: ScheduleControllerDependencies) {
  async function actor(request: Request) {
    const value = await dependencies.getActor(request);
    if (!value) throw new AppError("UNAUTHENTICATED", 401, "Authentication is required.");
    return value;
  }

  function queryParams(request: Request) {
    return Object.fromEntries(new URL(request.url).searchParams.entries());
  }

  return {
    async terms(request: Request) {
      try {
        const current = await actor(request);
        const parsed = termQuerySchema.safeParse(queryParams(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Schedule term query parameters are invalid."));
        const page = await getScheduleTerms(current, parsed.data.page, parsed.data.limit, dependencies.repository);
        return jsonSuccess(page.items, { page: parsed.data.page, limit: parsed.data.limit, total: page.total, totalPages: Math.ceil(page.total / parsed.data.limit) });
      } catch (error) { return handleError(error); }
    },
    async courses(request: Request) {
      try {
        const current = await actor(request);
        const parsed = scheduleCourseQuerySchema.safeParse(queryParams(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Schedule course query parameters are invalid."));
        const result = await getScheduleCourses(current, parsed.data, dependencies.repository);
        return jsonSuccess(result.items, { page: parsed.data.page, limit: parsed.data.limit, total: result.total, totalPages: Math.ceil(result.total / parsed.data.limit) });
      } catch (error) { return handleError(error); }
    },
    async events(request: Request) {
      try {
        const current = await actor(request);
        const parsed = scheduleEventQuerySchema.safeParse(queryParams(request));
        if (!parsed.success) return jsonError(new AppError("INVALID_REQUEST", 400, "Schedule event query parameters are invalid."));
        const result = await getScheduleEvents(current, parsed.data, dependencies.repository);
        return jsonSuccess(result.items, { page: parsed.data.page, limit: parsed.data.limit, total: result.total, totalPages: Math.ceil(result.total / parsed.data.limit) });
      } catch (error) { return handleError(error); }
    },
  };
}
