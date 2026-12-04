import { notificationControllers } from "@/server/controllers/notification-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";

async function patch(request: Request, context: { params: Promise<{ notificationId: string }> }) {
  const { notificationId } = await context.params;
  return notificationControllers.updateReadState(request, notificationId);
}

export const PATCH = withApiLogging("/api/v1/notifications/[notificationId]", "PATCH", patch);
