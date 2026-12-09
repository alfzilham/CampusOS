import { adminControllers } from "@/server/controllers/admin-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/admin/users", "GET", routeWith(adminControllers.users));
export const POST = withApiLogging("/api/v1/admin/users", "POST", routeWith(adminControllers.invite));
