import { getPrisma } from "@/server/db/prisma";
import { createHealthHandlers } from "@/server/health";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
const readiness = createHealthHandlers(async () => {
  await getPrisma().$queryRaw`SELECT 1`;
}).readiness;

export const GET = withApiLogging("/api/v1/health", "GET", readiness);
