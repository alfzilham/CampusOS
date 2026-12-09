import { recordsControllers } from "@/server/controllers/records-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/me/student-card", "GET", routeWith(recordsControllers.studentCard));
