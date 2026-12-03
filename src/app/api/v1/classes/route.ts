import { classControllers } from "@/server/controllers/class-controller-runtime";

export const runtime = "nodejs";
export const GET = classControllers.list;
