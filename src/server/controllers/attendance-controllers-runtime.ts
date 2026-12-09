import "server-only";
import { attendanceRepository } from "../models/attendance-model";
import { auditRepository } from "../models/audit-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createAttendanceControllers } from "./attendance-controllers";

export const attendanceControllers = createAttendanceControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  { repository: attendanceRepository, audit: (event) => recordAuditEvent(event, auditRepository) },
);
