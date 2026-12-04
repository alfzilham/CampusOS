import { createHealthHandlers } from "@/server/health";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/health", "GET", createHealthHandlers(async () => {}).liveness);
