import { notificationPreferenceControllers } from "@/server/controllers/notification-preference-controller-runtime";

export const runtime = "nodejs";
export const GET = notificationPreferenceControllers.get;
export const PATCH = notificationPreferenceControllers.patch;
