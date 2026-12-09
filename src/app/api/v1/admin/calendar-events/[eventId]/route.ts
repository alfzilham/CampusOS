import { classDocsControllers } from "@/server/controllers/class-docs-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const DELETE = withApiLogging("/api/v1/admin/calendar-events/[eventId]", "DELETE", routeWith(classDocsControllers.deleteEvent, "eventId"));
