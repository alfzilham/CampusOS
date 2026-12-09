# Backup and restore

## What is backed up

| Data | Where | Mechanism |
|---|---|---|
| PostgreSQL (all application data) | Neon | Automatic history for point-in-time restore (window depends on the Neon plan: check it and record it below) |
| Uploaded files | Supabase Storage bucket | Bucket is private; enable Supabase backups if on a paid plan, otherwise files are not recoverable after deletion |
| Source code and migrations | GitHub | Git history |
| Secrets | Vercel and the owner's password manager | Not in the repository |

Account deletion and retention jobs delete data permanently; they are intentional and are not undone by restoring a backup older than the deletion unless re-applied (see "After a restore").

## Restore procedure (database)

1. Declare the incident (INCIDENT_RESPONSE.md) and put the app in a safe state: remove `chat`, `media` and `signup` from `CAMPUSOS_FLAGS` and redeploy, or pause writes.
2. In Neon, create a **branch from the chosen point in time** (before the damage). Do not overwrite production in place.
3. Check the branch: row counts of `user`, `enrollment`, `grade`, `message`; latest `audit_log` timestamp; `prisma migrate status` against the branch URL using `DIRECT_URL`.
4. Point Vercel `DATABASE_URL` and `DIRECT_URL` to the branch (or promote it as the primary branch), redeploy, and run the smoke checks in DEPLOYMENT.md section 5.
5. Keep the damaged branch until the review is finished.

## After a restore

- Re-run retention jobs in dry-run mode first: `npm run user:purge-deleted -- --dry-run` and `npm run chat:purge-old -- --dry-run`. Accounts deleted after the restore point must be deleted again (check the incident note for the list).
- Revoke all sessions if the incident involved credentials.
- Files deleted from storage after the restore point stay deleted; messages that referenced them show no attachment.

## Restore drill (do before beta, then every 6 months)

Run against a Neon **branch of Staging**, never Production.

1. Note the time `T0` and a known row count (for example users and messages).
2. Delete a few synthetic rows in the staging database.
3. Create a branch at `T0`, connect to it, verify the rows and that `prisma migrate status` is clean.
4. Point a Preview deployment at the branch and sign in with a test account.
5. Record the results below, including how long it took.

| Date | Environment | Restore window checked | Time to restore | Result | Notes |
|---|---|---|---|---|---|
| (not yet performed: needs the owner's Neon access) | | | | | |
