import { lecturerClassControllers } from "@/server/controllers/lecturer-class-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const DELETE = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/roster/[enrollmentId]", "DELETE", routeWith(lecturerClassControllers.removeStudent, "offeringId", "enrollmentId"));
