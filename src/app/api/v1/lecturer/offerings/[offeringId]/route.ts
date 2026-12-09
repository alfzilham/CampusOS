import { lecturerClassControllers } from "@/server/controllers/lecturer-class-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/lecturer/offerings/[offeringId]", "GET", routeWith(lecturerClassControllers.get, "offeringId"));
export const PATCH = withApiLogging("/api/v1/lecturer/offerings/[offeringId]", "PATCH", routeWith(lecturerClassControllers.update, "offeringId"));
