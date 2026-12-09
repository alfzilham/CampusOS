import { AppError } from "./app-error";
import type { AppRole } from "../models/user-model";
import type { ScheduleCourseQuery, ScheduleEventQuery } from "../models/schedule-schema";
import type { ScheduleCourseDto, ScheduleEventDto, SchedulePage, ScheduleTermDto } from "../models/schedule-model";
import { isAppRole } from "../rbac";

export interface ScheduleActor { id: string; role: AppRole }
export interface ScheduleRepository {
  listTerms(ownerId: string, page: number, limit: number): Promise<SchedulePage<ScheduleTermDto>>;
  listCourses(ownerId: string, query: ScheduleCourseQuery): Promise<SchedulePage<ScheduleCourseDto>>;
  listEvents(ownerId: string, query: ScheduleEventQuery): Promise<SchedulePage<ScheduleEventDto>>;
}

function assertScheduleRole(actor: ScheduleActor) {
  if (!isAppRole(actor.role)) {
    throw new AppError("FORBIDDEN", 403, "You do not have permission to view this schedule.");
  }
}

export async function getScheduleTerms(actor: ScheduleActor, page: number, limit: number, repository: ScheduleRepository) {
  assertScheduleRole(actor);
  return repository.listTerms(actor.id, page, limit);
}

export async function getScheduleCourses(actor: ScheduleActor, query: ScheduleCourseQuery, repository: ScheduleRepository) {
  assertScheduleRole(actor);
  return repository.listCourses(actor.id, query);
}

export async function getScheduleEvents(actor: ScheduleActor, query: ScheduleEventQuery, repository: ScheduleRepository) {
  assertScheduleRole(actor);
  return repository.listEvents(actor.id, query);
}
