import { classControllers } from "@/server/controllers/class-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";

async function get(request: Request, context: { params: Promise<{ classId: string }> }) {
  const { classId } = await context.params;
  return classControllers.get(request, classId);
}

export const GET = withApiLogging("/api/v1/classes/[classId]", "GET", get);
