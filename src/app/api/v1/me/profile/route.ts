import { studentProfileControllers } from "@/server/controllers/student-profile-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/me/profile", "GET", studentProfileControllers.get);
export const PUT = withApiLogging("/api/v1/me/profile", "PUT", studentProfileControllers.put);
