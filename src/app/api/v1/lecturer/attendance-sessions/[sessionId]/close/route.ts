import { attendanceControllers } from "@/server/controllers/attendance-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const POST = withApiLogging("/api/v1/lecturer/attendance-sessions/[sessionId]/close", "POST", routeWith(attendanceControllers.close, "sessionId"));
