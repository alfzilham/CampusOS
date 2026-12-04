import { getPrisma } from "@/server/db/prisma";
import { createHealthHandlers } from "@/server/health";

export const runtime = "nodejs";
export const GET = createHealthHandlers(async () => {
  await getPrisma().$queryRaw`SELECT 1`;
}).readiness;
