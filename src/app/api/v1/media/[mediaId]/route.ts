import { mediaControllers } from "@/server/controllers/media-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const DELETE = withApiLogging("/api/v1/media/[mediaId]", "DELETE", routeWith(mediaControllers.remove, "mediaId"));
