import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { SupabaseStorageService } from "../src/server/services/storage/supabase-adapter";
import { MESSAGE_RETENTION_MONTHS, purgeExpiredMessages, type ChatRepository } from "../src/server/services/chat-service";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info(`Usage: npm run chat:purge-old [-- --dry-run]\nDeletes chat messages older than ${MESSAGE_RETENTION_MONTHS} months and removes their attachment files. Run by the owner or a scheduled job against the intended database.`);
  process.exit(0);
}

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) { console.error("DIRECT_URL or DATABASE_URL is required."); process.exit(1); }

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const dryRun = process.argv.includes("--dry-run");

const repository: Pick<ChatRepository, "purgeMessagesBefore"> = {
  async purgeMessagesBefore(cutoff) {
    if (dryRun) return { deleted: await prisma.message.count({ where: { createdAt: { lt: cutoff } } }), mediaKeys: [] };
    return prisma.$transaction(async (tx) => {
      const withFiles = await tx.message.findMany({ where: { createdAt: { lt: cutoff }, attachmentId: { not: null } }, select: { attachment: { select: { id: true, key: true } } } });
      const files = withFiles.flatMap((m) => (m.attachment ? [m.attachment] : []));
      if (files.length > 0) await tx.mediaFile.updateMany({ where: { id: { in: files.map((f) => f.id) }, deletedAt: null }, data: { deletedAt: new Date() } });
      const { count } = await tx.message.deleteMany({ where: { createdAt: { lt: cutoff } } });
      return { deleted: count, mediaKeys: files.map((f) => f.key) };
    });
  },
};

try {
  const result = await purgeExpiredMessages(new Date(), { repository: repository as ChatRepository });
  if (result.mediaKeys.length > 0) {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const storage = new SupabaseStorageService(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.CAMPUSOS_STORAGE_BUCKET ?? "campusos-files");
      for (const key of result.mediaKeys) await storage.remove(key).catch(() => undefined);
    } else {
      console.warn("Storage is not configured; attachment files were marked deleted but not removed from storage.");
    }
  }
  console.info(dryRun ? `Dry run: ${result.deleted} message(s) older than ${result.cutoff.toISOString()} would be deleted.` : `Deleted ${result.deleted} message(s) and ${result.mediaKeys.length} file(s).`);
} catch {
  console.error("Purge failed. Check the database and storage configuration.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
