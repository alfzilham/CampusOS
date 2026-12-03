import "server-only";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import {
  listOwnedNotifications,
  markAllOwnedNotificationsRead,
  updateOwnedNotificationReadState,
} from "../models/notification-model";
import { createNotificationControllers } from "./notification-controller";

export const notificationControllers = createNotificationControllers({
  getActor: (request, scopes) => getAuthenticatedProfile(request, scopes),
  assertMutationOrigin: assertCookieMutationOrigin,
  repository: { listOwnedNotifications, updateOwnedNotificationReadState, markAllOwnedNotificationsRead },
});
