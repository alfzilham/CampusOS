import { roleRequestControllers } from "@/server/controllers/role-request-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";

async function post(request: Request, context: { params: Promise<{ requestId: string }> }) {
  const { requestId } = await context.params;
  return roleRequestControllers.adminDecide(request, requestId);
}

export const POST = withApiLogging("/api/v1/admin/role-requests/[requestId]/decision", "POST", post);
