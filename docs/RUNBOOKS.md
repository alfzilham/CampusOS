# Runbooks

Short procedures for operators. Never run migrations, seed or user-creation commands against Production from an automated agent; the owner runs them.

## Deploy and roll back

- Merge to `main` deploys to Vercel. Check Web CI and E2E first.
- Roll back from the Vercel dashboard by promoting the previous deployment. Database migrations are additive, so the previous code keeps working after a rollback.
- A failed migration: do not edit applied migrations. Restore from a Neon branch if data is damaged (BACKUP_RESTORE.md), otherwise fix forward with a new migration.

## Switch a feature off quickly

Remove the flag from `CAMPUSOS_FLAGS` (`signup`, `roleRequests`, `chat`, `media`) in Vercel and redeploy. In production nothing is on unless listed. News and Jelajah have no flag.

## Rotate a secret

1. Generate the new value in the provider (Supabase, Resend, Turnstile, Neon role) or with a password manager (`BETTER_AUTH_SECRET`, at least 32 random characters).
2. Update it in Vercel for Production and Preview, redeploy.
3. Revoke the old value at the provider. Rotating `BETTER_AUTH_SECRET` signs everyone out.
4. Record the rotation in the incident note. Never paste the value anywhere else.

## Email is not arriving

Check the Resend dashboard (domain verified, API key valid, suppression list). While down, sign-up and role requests fail closed; password reset also depends on email. Users can retry later; operators can set a temporary password with `npm run user:set-password` through a private channel.

## File storage is failing

Uploads return 503 and downloads fail. Check the Supabase project status and the service key. Chat and everything else keep working; remove `media` from `CAMPUSOS_FLAGS` to hide the feature while fixing.

## Abuse or harassment report

1. Admin opens **Laporan** in the staff area, reads the item, and hides the message or removes the file with the takedown button.
2. If the person keeps offending, disable the account in **Pengguna**. Everything is in the audit log.
3. For threats to safety, preserve the evidence and contact the campus authorities.

## Erasure request (UU PDP)

Verify the requester by their signed-in session or their campus email. Account deletion is self-service (30-day grace, then `npm run user:purge-deleted`, which removes stored files before the rows). For an immediate erasure the owner runs the purge after the grace period is waived by setting the request date back in the database, then confirms the storage prefix `media/<userId>/` is empty. If storage is unavailable the purge keeps the account and exits non-zero; rerun it after fixing storage. Reply within 3 x 24 hours acknowledging the request and complete it within 30 days. Record it in the privacy request log.

## Scheduled jobs (until a scheduler exists)

| Command | Frequency |
|---|---|
| `npm run user:purge-deleted` | Weekly |
| `npm run chat:purge-old` | Weekly |
| `npm run audit:purge-old` | Monthly |

All accept `-- --dry-run`. Run with the production `DIRECT_URL` and (for chat) the Supabase variables.

## Operator checklist before beta

Migrations applied (Preview first), env vars set, flags set, first admin granted with `npm run user:set-role`, mobile OAuth client re-provisioned, restore drill done, load test run on Staging, Sentry DSN configured, privacy contact mailbox monitored.
