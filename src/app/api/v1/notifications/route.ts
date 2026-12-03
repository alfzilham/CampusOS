import { notificationControllers } from "@/server/controllers/notification-controller-runtime";

export const runtime = "nodejs";
export const GET = notificationControllers.list;
