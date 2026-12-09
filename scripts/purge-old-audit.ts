import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const RETENTION_MONTHS = 24;

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info(`Usage: npm run audit:purge-old [-- --dry-run]\nDeletes audit log entries older than ${RETENTION_MONTHS} months. Run by the owner or a scheduled job against the intended database.`);
  process.exit(0);
}

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) { console.error("DIRECT_URL or DATABASE_URL is required."); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const dryRun = process.argv.includes("--dry-run");
const cutoff = new Date();
cutoff.setUTCMonth(cutoff.getUTCMonth() - RETENTION_MONTHS);

try {
  const where = { createdAt: { lt: cutoff } };
  const count = dryRun ? await prisma.auditLog.count({ where }) : (await prisma.auditLog.deleteMany({ where })).count;
  console.info(dryRun ? `Dry run: ${count} audit entries older than ${cutoff.toISOString()} would be deleted.` : `Deleted ${count} audit entries older than ${cutoff.toISOString()}.`);
} catch {
  console.error("Purge failed. Check the database connection.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
