import { notificationControllers } from "@/server/controllers/notification-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const POST = withApiLogging("/api/v1/notifications/read-all", "POST", notificationControllers.markAllRead);
