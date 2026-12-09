import { labControllers } from "@/server/controllers/lab-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/assistants", "GET", routeWith(labControllers.assistants, "offeringId"));
export const POST = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/assistants", "POST", routeWith(labControllers.assign, "offeringId"));
