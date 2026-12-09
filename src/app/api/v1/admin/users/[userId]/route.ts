import { adminControllers } from "@/server/controllers/admin-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const PATCH = withApiLogging("/api/v1/admin/users/[userId]", "PATCH", routeWith(adminControllers.updateUser, "userId"));
