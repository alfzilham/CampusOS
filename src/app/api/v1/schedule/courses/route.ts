import { scheduleControllers } from "@/server/controllers/schedule-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/schedule/courses", "GET", scheduleControllers.courses);
