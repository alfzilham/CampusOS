import { notificationControllers } from "@/server/controllers/notification-controller-runtime";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ notificationId: string }> }) {
  const { notificationId } = await context.params;
  return notificationControllers.updateReadState(request, notificationId);
}
