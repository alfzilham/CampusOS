import { academicModuleControllers } from "@/server/controllers/academic-module-controller-runtime";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  return academicModuleControllers.get(request, slug);
}
