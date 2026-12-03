import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { getServerEnv } from "../env";

const globalForPrisma = globalThis as typeof globalThis & { campusosPrisma?: PrismaClient };

export function getPrisma() {
  const env = getServerEnv();
  if (env.CAMPUSOS_DEMO_MODE || !env.DATABASE_URL) {
    throw new Error("A database connection is unavailable while CampusOS demo mode is enabled.");
  }

  if (!globalForPrisma.campusosPrisma) {
    const adapter = new PrismaPg({
      connectionString: env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
    });
    globalForPrisma.campusosPrisma = new PrismaClient({ adapter });
  }

  return globalForPrisma.campusosPrisma;
}
