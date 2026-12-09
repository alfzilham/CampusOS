import { assignmentControllers } from "@/server/controllers/assignment-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/tasks/[taskId]/submission", "GET", routeWith(assignmentControllers.submission, "taskId"));
export const PUT = withApiLogging("/api/v1/tasks/[taskId]/submission", "PUT", routeWith(assignmentControllers.submit, "taskId"));
