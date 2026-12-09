import { adminControllers } from "@/server/controllers/admin-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/admin/final-projects", "GET", routeWith(adminControllers.projects));
