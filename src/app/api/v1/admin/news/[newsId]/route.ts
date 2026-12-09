import { contentControllers } from "@/server/controllers/content-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/admin/news/[newsId]", "GET", routeWith(contentControllers.adminGet, "newsId"));
export const PATCH = withApiLogging("/api/v1/admin/news/[newsId]", "PATCH", routeWith(contentControllers.update, "newsId"));
export const DELETE = withApiLogging("/api/v1/admin/news/[newsId]", "DELETE", routeWith(contentControllers.remove, "newsId"));
