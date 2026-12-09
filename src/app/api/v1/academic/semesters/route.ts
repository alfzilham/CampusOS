import { enrollmentControllers } from "@/server/controllers/enrollment-controllers-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/academic/semesters", "GET", enrollmentControllers.semesters);
