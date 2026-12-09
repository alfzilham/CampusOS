import { lecturerClassControllers } from "@/server/controllers/lecturer-class-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/academic/offerings/[offeringId]/announcements", "GET", routeWith(lecturerClassControllers.announcements, "offeringId"));
