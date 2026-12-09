import { roleRequestControllers } from "@/server/controllers/role-request-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/me/role-requests", "GET", roleRequestControllers.listOwn);
export const POST = withApiLogging("/api/v1/me/role-requests", "POST", roleRequestControllers.create);
