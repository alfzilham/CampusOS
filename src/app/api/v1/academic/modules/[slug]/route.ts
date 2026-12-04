import { academicModuleControllers } from "@/server/controllers/academic-module-controller-runtime";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";

async function get(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  return academicModuleControllers.get(request, slug);
}

export const GET = withApiLogging("/api/v1/academic/modules/[slug]", "GET", get);
