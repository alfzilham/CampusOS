import { contentControllers } from "@/server/controllers/content-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/admin/news", "GET", routeWith(contentControllers.adminList));
export const POST = withApiLogging("/api/v1/admin/news", "POST", routeWith(contentControllers.create));
