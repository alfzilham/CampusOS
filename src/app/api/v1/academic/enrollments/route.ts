import { enrollmentControllers } from "@/server/controllers/enrollment-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/academic/enrollments", "GET", routeWith(enrollmentControllers.krs));
export const POST = withApiLogging("/api/v1/academic/enrollments", "POST", routeWith(enrollmentControllers.enroll));
