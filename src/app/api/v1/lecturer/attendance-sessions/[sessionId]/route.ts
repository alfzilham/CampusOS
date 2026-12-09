import { attendanceControllers } from "@/server/controllers/attendance-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/lecturer/attendance-sessions/[sessionId]", "GET", routeWith(attendanceControllers.session, "sessionId"));
