import { contentControllers } from "@/server/controllers/content-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/news/[slug]", "GET", routeWith(contentControllers.get, "slug"));
