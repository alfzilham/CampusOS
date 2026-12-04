import { taskControllers } from "@/server/controllers/task-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/tasks", "GET", taskControllers.list);
