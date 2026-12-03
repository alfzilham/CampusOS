import { taskControllers } from "@/server/controllers/task-controller-runtime";

export const runtime = "nodejs";
export const GET = taskControllers.list;
