import { mediaControllers } from "@/server/controllers/media-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/media/[mediaId]/url", "GET", routeWith(mediaControllers.url, "mediaId"));
