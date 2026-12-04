import { notificationPreferenceControllers } from "@/server/controllers/notification-preference-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/me/notification-preferences", "GET", notificationPreferenceControllers.get);
export const PATCH = withApiLogging("/api/v1/me/notification-preferences", "PATCH", notificationPreferenceControllers.patch);
