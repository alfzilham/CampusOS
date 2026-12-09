import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DELETION_GRACE_DAYS, purgeDeletedAccounts, type AccountRepository } from "../src/server/services/account-service";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info(`Usage: npm run user:purge-deleted [-- --dry-run]\nPermanently deletes accounts whose deletion was requested more than ${DELETION_GRACE_DAYS} days ago. Run by the owner or a scheduled job against the intended database.`);
  process.exit(0);
}

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) { console.error("DIRECT_URL or DATABASE_URL is required."); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const dryRun = process.argv.includes("--dry-run");

const repository: Pick<AccountRepository, "findExpiredDeletionIds" | "deleteUsers"> = {
  async findExpiredDeletionIds(cutoff) {
    return (await prisma.user.findMany({ where: { deletionRequestedAt: { lt: cutoff } }, select: { id: true } })).map((row) => row.id);
  },
  async deleteUsers(ids) {
    return dryRun ? 0 : (await prisma.user.deleteMany({ where: { id: { in: ids } } })).count;
  },
};

try {
  const count = await purgeDeletedAccounts(new Date(), {
    repository: repository as AccountRepository,
    audit: async (event) => {
      if (dryRun) return;
      await prisma.auditLog.create({ data: { id: crypto.randomUUID(), actorId: null, actorRole: null, action: event.action, targetType: event.targetType ?? null, targetId: event.targetId ?? null, metadata: {} } });
    },
  });
  console.info(dryRun ? "Dry run: no accounts were deleted." : `Purged ${count} account(s).`);
} catch {
  console.error("Purge failed. Check the database connection.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
