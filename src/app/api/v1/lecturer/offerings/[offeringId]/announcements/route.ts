import { lecturerClassControllers } from "@/server/controllers/lecturer-class-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const POST = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/announcements", "POST", routeWith(lecturerClassControllers.postAnnouncement, "offeringId"));
