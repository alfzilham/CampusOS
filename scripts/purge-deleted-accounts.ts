import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { SupabaseStorageService } from "../src/server/services/storage/supabase-adapter";
import { DELETION_GRACE_DAYS, purgeDeletedAccounts, type AccountRepository, type AccountStorage } from "../src/server/services/account-service";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info(`Usage: npm run user:purge-deleted [-- --dry-run]\nPermanently deletes accounts whose deletion was requested more than ${DELETION_GRACE_DAYS} days ago. Removes the account's stored files first (requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY); an account with a file that cannot be removed is kept and audited so the run can be retried. Run by the owner or a scheduled job against the intended database.`);
  process.exit(0);
}

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) { console.error("DIRECT_URL or DATABASE_URL is required."); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const dryRun = process.argv.includes("--dry-run");
const storage: AccountStorage | undefined = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  ? new SupabaseStorageService(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.CAMPUSOS_STORAGE_BUCKET ?? "campusos-files")
  : undefined;
if (!storage) console.warn("Storage is not configured; accounts that still have stored files will not be purged.");

const repository: Pick<AccountRepository, "findExpiredDeletionIds" | "findOwnedFileKeys" | "deleteUsers"> = {
  async findExpiredDeletionIds(cutoff) {
    return (await prisma.user.findMany({ where: { deletionRequestedAt: { lt: cutoff } }, select: { id: true } })).map((row) => row.id);
  },
  async findOwnedFileKeys(userIds) {
    return dryRun ? [] : prisma.mediaFile.findMany({ where: { ownerId: { in: userIds } }, select: { ownerId: true, key: true } }).then((rows) => rows.map((row) => ({ userId: row.ownerId, key: row.key })));
  },
  async deleteUsers(ids) {
    return dryRun ? 0 : (await prisma.user.deleteMany({ where: { id: { in: ids } } })).count;
  },
};

try {
  const result = await purgeDeletedAccounts(new Date(), {
    repository: repository as AccountRepository,
    storage: dryRun ? undefined : storage,
    audit: async (event) => {
      if (dryRun) return;
      await prisma.auditLog.create({ data: { id: crypto.randomUUID(), actorId: null, actorRole: null, action: event.action, targetType: event.targetType ?? null, targetId: event.targetId ?? null, metadata: (event.metadata ?? {}) as Prisma.InputJsonValue } });
    },
  });
  if (dryRun) {
    console.info("Dry run: no accounts were deleted and no files were removed.");
  } else {
    console.info(`Purged ${result.purged} account(s).`);
    if (result.failed.length > 0) {
      console.error(`Purge incomplete for ${result.failed.length} account(s): stored files could not be removed. Nothing was deleted for them; fix storage and rerun. See the account.purge_failed audit entries.`);
      process.exitCode = 1;
    }
  }
} catch {
  console.error("Purge failed. Check the database connection.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
