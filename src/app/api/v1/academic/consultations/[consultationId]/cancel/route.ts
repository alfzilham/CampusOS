import { guidanceControllers } from "@/server/controllers/guidance-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const POST = withApiLogging("/api/v1/academic/consultations/[consultationId]/cancel", "POST", routeWith(guidanceControllers.cancelConsultation, "consultationId"));
