import { classDocsControllers } from "@/server/controllers/class-docs-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const PUT = withApiLogging("/api/v1/lecturer/offerings/[offeringId]/rps", "PUT", routeWith(classDocsControllers.saveRps, "offeringId"));
