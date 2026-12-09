import { labControllers } from "@/server/controllers/lab-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const DELETE = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/assistants/[assistantId]", "DELETE", routeWith(labControllers.unassign, "offeringId", "assistantId"));
