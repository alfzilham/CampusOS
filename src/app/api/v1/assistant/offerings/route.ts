import { labControllers } from "@/server/controllers/lab-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/assistant/offerings", "GET", routeWith(labControllers.offerings));
