import "server-only";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import {
  getOwnedNotificationPreferences,
  findOwnedCourseIds,
  updateOwnedNotificationPreferences,
} from "../models/notification-preference-model";
import { createNotificationPreferenceControllers } from "./notification-preference-controller";

export const notificationPreferenceControllers = createNotificationPreferenceControllers({
  getActor: (request, scopes) => getAuthenticatedProfile(request, scopes),
  assertMutationOrigin: assertCookieMutationOrigin,
  repository: { getOwnedNotificationPreferences, findOwnedCourseIds, updateOwnedNotificationPreferences },
});
