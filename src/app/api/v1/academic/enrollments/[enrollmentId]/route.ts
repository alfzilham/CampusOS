import { enrollmentControllers } from "@/server/controllers/enrollment-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const DELETE = withApiLogging("/api/v1/academic/enrollments/[enrollmentId]", "DELETE", routeWith(enrollmentControllers.drop, "enrollmentId"));
