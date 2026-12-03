import "server-only";
import { getAuthenticatedProfile } from "../services/auth-service";
import { listOwnedCourses, listOwnedScheduleEvents, listOwnedTerms } from "../models/schedule-model";
import { createScheduleControllers } from "./schedule-controller";

export const scheduleControllers = createScheduleControllers({
  getActor: (request) => getAuthenticatedProfile(request, ["schedule:read"]),
  repository: { listTerms: listOwnedTerms, listCourses: listOwnedCourses, listEvents: listOwnedScheduleEvents },
});
