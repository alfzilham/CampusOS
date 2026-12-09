import { guidanceControllers } from "@/server/controllers/guidance-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const PUT = withApiLogging("/api/v1/admin/final-projects/[projectId]/supervisor", "PUT", routeWith(guidanceControllers.assignSupervisor, "projectId"));
