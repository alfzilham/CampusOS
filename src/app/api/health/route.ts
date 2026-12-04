import { createHealthHandlers } from "@/server/health";

export const runtime = "nodejs";
export const GET = createHealthHandlers(async () => {}).liveness;
