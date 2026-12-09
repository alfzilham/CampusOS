import { lecturerClassControllers } from "@/server/controllers/lecturer-class-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/roster", "GET", routeWith(lecturerClassControllers.roster, "offeringId"));
export const POST = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/roster", "POST", routeWith(lecturerClassControllers.addStudent, "offeringId"));
