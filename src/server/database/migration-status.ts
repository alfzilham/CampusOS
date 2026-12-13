/**
 * Read-only comparison between the migrations committed in `prisma/migrations`
 * and the rows recorded in `_prisma_migrations` on a target database.
 */

export interface AppliedMigration {
  migrationName: string;
  finishedAt: Date | null;
  rolledBackAt: Date | null;
}

export interface MigrationAssessment {
  /** Committed migrations that the database has not applied yet. */
  pending: string[];
  /** Recorded migrations that started but never finished (Prisma blocks deploys on these). */
  failed: string[];
  /** Applied migrations that are not committed locally (database is ahead or diverged). */
  unknownApplied: string[];
}

export function assessMigrations(localMigrations: string[], applied: AppliedMigration[]): MigrationAssessment {
  const appliedNames = new Set(applied.map((row) => row.migrationName));
  const localNames = new Set(localMigrations);
  return {
    pending: localMigrations.filter((name) => !appliedNames.has(name)),
    failed: applied.filter((row) => row.finishedAt === null && row.rolledBackAt === null).map((row) => row.migrationName),
    unknownApplied: applied.filter((row) => row.rolledBackAt === null && !localNames.has(row.migrationName)).map((row) => row.migrationName),
  };
}

export function isBlocking(assessment: MigrationAssessment): boolean {
  return assessment.pending.length > 0 || assessment.failed.length > 0;
}
