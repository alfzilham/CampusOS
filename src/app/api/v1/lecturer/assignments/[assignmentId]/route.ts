import { assignmentControllers } from "@/server/controllers/assignment-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/lecturer/assignments/[assignmentId]", "GET", routeWith(assignmentControllers.detail, "assignmentId"));
export const PATCH = withApiLogging("/api/v1/lecturer/assignments/[assignmentId]", "PATCH", routeWith(assignmentControllers.update, "assignmentId"));
export const DELETE = withApiLogging("/api/v1/lecturer/assignments/[assignmentId]", "DELETE", routeWith(assignmentControllers.remove, "assignmentId"));
