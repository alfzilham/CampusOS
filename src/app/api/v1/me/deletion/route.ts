import { accountControllers } from "@/server/controllers/account-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/me/deletion", "GET", accountControllers.deletionStatus);
export const POST = withApiLogging("/api/v1/me/deletion", "POST", accountControllers.requestDeletion);
export const DELETE = withApiLogging("/api/v1/me/deletion", "DELETE", accountControllers.cancelDeletion);
