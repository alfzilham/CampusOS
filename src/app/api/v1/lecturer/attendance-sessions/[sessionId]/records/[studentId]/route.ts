import { attendanceControllers } from "@/server/controllers/attendance-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const PUT = withApiLogging("/api/v1/lecturer/attendance-sessions/[sessionId]/records/[studentId]", "PUT", routeWith(attendanceControllers.mark, "sessionId", "studentId"));
