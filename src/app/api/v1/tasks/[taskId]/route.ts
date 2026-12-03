import { taskControllers } from "@/server/controllers/task-controller-runtime";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await context.params;
  return taskControllers.get(request, taskId);
}
