import { taskControllers } from "@/server/controllers/task-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";

async function get(request: Request, context: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await context.params;
  return taskControllers.get(request, taskId);
}

export const GET = withApiLogging("/api/v1/tasks/[taskId]", "GET", get);
