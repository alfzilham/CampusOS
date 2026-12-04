import { getMeController } from "@/server/controllers/me-controller";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/me", "GET", getMeController);
