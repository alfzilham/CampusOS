import { assignmentControllers } from "@/server/controllers/assignment-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/assignments", "GET", routeWith(assignmentControllers.list, "offeringId"));
export const POST = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/assignments", "POST", routeWith(assignmentControllers.create, "offeringId"));
