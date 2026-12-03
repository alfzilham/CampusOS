import { academicModuleControllers } from "@/server/controllers/academic-module-controller-runtime";

export const runtime = "nodejs";
export const GET = academicModuleControllers.list;
