import { classControllers } from "@/server/controllers/class-controller-runtime";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ classId: string }> }) {
  const { classId } = await context.params;
  return classControllers.get(request, classId);
}
