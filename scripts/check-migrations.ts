import { readdirSync } from "node:fs";
import { join } from "node:path";
import nextEnv from "@next/env";
import { Client } from "pg";
import { assessMigrations, isBlocking, type AppliedMigration } from "../src/server/database/migration-status";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.info("Usage: npm run db:check\nRead-only: compares prisma/migrations with _prisma_migrations on the database at DIRECT_URL (or DATABASE_URL). Exits 1 when a committed migration is pending or a recorded migration failed. Never writes to the database.");
  process.exit(0);
}

nextEnv.loadEnvConfig(process.cwd());

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DIRECT_URL or DATABASE_URL is required.");
  process.exit(1);
}

const localMigrations = readdirSync(join(process.cwd(), "prisma", "migrations"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const client = new Client({ connectionString: url });
try {
  await client.connect();
  const { rows } = await client.query<AppliedMigration>(
    'SELECT migration_name AS "migrationName", finished_at AS "finishedAt", rolled_back_at AS "rolledBackAt" FROM _prisma_migrations',
  );
  const assessment = assessMigrations(localMigrations, rows);
  console.info(`Checked ${localMigrations.length} committed migration(s) against ${rows.length} recorded row(s).`);
  if (assessment.pending.length) console.error(`Pending (not applied): ${assessment.pending.join(", ")}`);
  if (assessment.failed.length) console.error(`Failed (recorded but not finished): ${assessment.failed.join(", ")}`);
  if (assessment.unknownApplied.length) console.warn(`Applied but not committed locally: ${assessment.unknownApplied.join(", ")}`);
  if (isBlocking(assessment)) {
    console.error("Database is not up to date. Apply the migrations (owner only) before deploying.");
    process.exitCode = 1;
  } else {
    console.info("Database schema is up to date for the committed migrations.");
  }
} catch {
  console.error("Could not read migration status. Check the database connection.");
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
