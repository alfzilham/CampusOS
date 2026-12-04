import { academicModuleControllers } from "@/server/controllers/academic-module-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/academic/modules", "GET", academicModuleControllers.list);
