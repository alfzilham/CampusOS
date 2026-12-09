import { guidanceControllers } from "@/server/controllers/guidance-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const PATCH = withApiLogging("/api/v1/lecturer/consultations/[consultationId]", "PATCH", routeWith(guidanceControllers.updateConsultation, "consultationId"));
