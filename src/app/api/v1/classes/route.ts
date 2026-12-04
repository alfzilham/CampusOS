import { classControllers } from "@/server/controllers/class-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/classes", "GET", classControllers.list);
