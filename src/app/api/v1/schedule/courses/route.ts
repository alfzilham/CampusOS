import { scheduleControllers } from "@/server/controllers/schedule-controller-runtime";

export const runtime = "nodejs";
export const GET = scheduleControllers.courses;
