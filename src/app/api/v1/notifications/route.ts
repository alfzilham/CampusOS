import { notificationControllers } from "@/server/controllers/notification-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/notifications", "GET", notificationControllers.list);
