# Deployment runbook

This runbook prepares CampusOS for a controlled first production launch. It does not deploy or create a release. Keep Preview data synthetic and separate from production.

## 1. Create Neon and Vercel projects

1. Create a Neon project in AWS Singapore (`aws-ap-southeast-1`). Neon fixes the region at project creation; keep the application close to the database ([Neon regions](https://neon.com/docs/introduction/regions)).
2. Create separate `production` and `preview` database branches. Use the production branch only for real accounts. Preview must contain synthetic data; do not copy real student records into it.
3. Copy the pooled connection string for `DATABASE_URL` and the direct connection string for `DIRECT_URL`. The pooled hostname contains `-pooler` and is suitable for app requests; use the direct URL for Prisma migrations ([Neon connection pooling](https://neon.com/docs/connect/connection-pooling)). Each environment must use URLs for its own branch. Keep `sslmode=verify-full` in both URLs: it verifies the certificate and hostname, and `pg` warns on weaker SSL modes.
4. Import this repository into Vercel with the repository root as the project root and the Next.js preset. Use Node.js 24.x. Keep `npm ci` as install command and `npm run build` as build command. The build validates production env, generates Prisma Client and builds Next.js; it does not run migrations.
5. Set the Vercel Function region to `sin1` (Singapore, `ap-southeast-1`) to match Neon ([Vercel regions](https://vercel.com/docs/regions), [Function region configuration](https://vercel.com/docs/functions/configuring-functions/region)).

## 2. Configure environment variables

Set values separately under Vercel **Production** and **Preview**. Vercel applies variable changes to new deployments, so redeploy after changing them ([environment variables](https://vercel.com/docs/environment-variables), [deployment environments](https://vercel.com/docs/deployments/environments)).

| Variable | Production | Preview |
| --- | --- | --- |
| `DATABASE_URL` | Pooled URL for production Neon branch | Pooled URL for preview Neon branch |
| `DIRECT_URL` | Direct URL for production Neon branch | Direct URL for preview Neon branch |
| `BETTER_AUTH_SECRET` | Unique random secret, at least 32 characters | Different unique random secret, at least 32 characters |
| `BETTER_AUTH_URL` | Exact canonical HTTPS origin | Exact stable Preview origin used to sign in |
| `CAMPUSOS_MOBILE_CLIENT_ID` | `campusos-mobile` (or provisioned client ID) | Preview OAuth client ID if used |
| `CAMPUSOS_MOBILE_REDIRECT_URI` | `com.campusos.app:/oauth2redirect` | Same exact URI if mobile Preview is used |
| `RESEND_API_KEY` | Resend API key (owner-provided; leave unset until the sending domain is verified) | Optional; unset uses the console adapter |
| `CAMPUSOS_EMAIL_FROM` | Verified sender, e.g. `CampusOS <no-reply@your-domain>` | Optional |
| `SUPABASE_URL` | Supabase project URL (owner-provided) | Optional; unset uses in-memory storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key, server-side only, never `NEXT_PUBLIC_` | Optional |
| `CAMPUSOS_STORAGE_BUCKET` | Private bucket name (default `campusos-files`) | Optional |
| `SENTRY_DSN` | Sentry DSN (owner-provided, optional) | Optional, separate project or environment tag |
| `SENTRY_ENVIRONMENT` | `production` | `preview` |
| `CAMPUSOS_FLAGS` | Comma-separated enabled flags; leave empty until a feature is ready | Empty or `*` |
| `CAMPUSOS_ALLOWED_EMAIL_DOMAINS` | `ac.id` (subdomains match) | `ac.id` |
| `CAMPUSOS_EMAIL_DOMAIN_DENYLIST` | Optional comma list | Optional |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret (owner-provided) | Turnstile test secret |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (public) | Turnstile test site key |
| `CAMPUSOS_SEED_USER_ID` | Leave unset | Leave unset except an explicit synthetic seed operation |

Without `RESEND_API_KEY` and `CAMPUSOS_EMAIL_FROM`, production uses a disabled email adapter (email-dependent features such as sign-up stay behind flags); non-production logs only the recipient domain and subject to the console.

Create the Supabase bucket as **private** (no public access); CampusOS only hands out signed URLs valid for at most 15 minutes. Without Supabase keys, production disables file features. Realtime for Pesan uses polling plus Server-Sent Events through `src/server/services/realtime/`; the in-process transport is per serverless instance, so clients always poll to catch up and the transport can be swapped for a shared broker later.

Error reporting (`src/server/monitoring/`) sends only a scrubbed message, a stack with project-relative paths, the route without query string, method and request id. It never sends request bodies, headers, cookies, query strings, user ids or emails, and does nothing when `SENTRY_DSN` is unset. Browser-side capture is not enabled; it would need a CSP `connect-src` change and its own review.

Run migration `20261209120000_verify_existing_users` together with the next deploy: it marks accounts provisioned before self-service sign-up as email-verified, because sign-in now requires verification. `signup` additionally needs `TURNSTILE_SECRET_KEY` in production.

Vercel manages `NODE_ENV` and `VERCEL_ENV`; do not override them. Never set `CAMPUSOS_ALLOW_SEED` in Vercel. Delete `CAMPUSOS_DEMO_MODE` and `NEXT_PUBLIC_CAMPUSOS_DEMO_MODE` if they are still set: demo mode was removed in v2.0.0 and `true` is rejected. `BETTER_AUTH_URL` must match the origin users visit because trusted origins are exact; avoid wildcard Preview origins. Keep Preview database and auth secrets distinct from Production.

## 3. Deploy schema changes and promote

1. Confirm the production Neon branch and direct migration URL. Before a migration, create a named Neon branch snapshot from production.
2. Merge the reviewed change and let Vercel create the production deployment. Keep the production domain from serving that deployment until migration and smoke checks pass; use staged/manual promotion where configured.
3. From the repository root, with the Production `DIRECT_URL` available in the shell, run `npm run db:migrate`. `prisma7.config.ts` selects `DIRECT_URL` first. Do not run migrations as a Vercel build step.
4. Check `npx prisma migrate status`, then promote/assign the deployment to the production domain and verify the canonical HTTPS origin.

For Preview, migrate its own branch before exercising the deployment. `npm run db:seed` is guarded: seed only a synthetic student in a non-production environment, with `CAMPUSOS_ALLOW_SEED=true` and `CAMPUSOS_SEED_USER_ID` set explicitly.

## 4. Provision accounts and OAuth

Self-service sign-up stays off in production until `CAMPUSOS_FLAGS` includes `signup` (see section 10). Operators can always provision accounts with the trusted local CLI against the intended database:

```powershell
npm run user:create -- --name "Student Name" --email student@example.edu --username student --role student
npm run user:set-password -- --user-id <id>
npm run user:set-role -- --user-id <id> --role assistant
```

`user:create` requires `--name`, `--email`, and `--role` (`student` or `assistant`); `--username` is optional. Run `npm run user:create -- --help` to print usage without loading environment files or connecting to the database.

The CLI prints a one-time temporary password; deliver it through a secure channel and require the person to change it in **Akun**. Password reset invalidates existing sessions. See [Authentication](AUTHENTICATION.md).

Provision the mobile OAuth client with the exact native redirect URI and verify it without changing the provider:

```powershell
npm run auth:provision-mobile -- --check
```

Successful check output includes only the client ID. See [OAuth setup](OAUTH_SETUP.md).

## 5. Smoke checks

After promotion, check:

1. `/api/health` returns `{"status":"ok"}` and `/api/v1/health` returns HTTP 200 with `{"status":"ok"}`.
2. Landing page, `/privacy`, `/terms`, and `/docs/pasang-aplikasi` load over HTTPS; `/downloads/android.json` reports no APK URL until an actual signed release is published.
3. The first provisioned user can sign in, change their password at `/app/akun`, sign out, and sign in again.
4. `/api/v1/me` and a small set of authenticated owner-scoped endpoints return only the signed-in user's data.
5. `npm run auth:provision-mobile -- --check` succeeds from a trusted local environment.

Do not represent demo fixtures as official campus records. Avoid using real student records in screenshots, Preview, or logs.

## 6. Rollback and credentials

For an application regression, use Vercel Instant Rollback to route traffic to the prior deployment. It does not restore database state or environment variables; after rollback, automatic production-domain assignment is disabled until rollback is undone or a deployment is promoted ([Instant Rollback](https://vercel.com/docs/instant-rollback), [promoting deployments](https://vercel.com/docs/deployments/promoting-a-deployment)).

For a failed schema migration, assess forward repair first. Neon restore replaces the selected branch state and can interrupt connections; retain the pre-migration branch and account for writes made since the snapshot ([Neon branches](https://neon.com/docs/manage/branches), [instant restore](https://neon.com/docs/postgres/backup-restore/branch-restore)). Coordinate application rollback with database compatibility.

To rotate the auth secret, update the matching Vercel environment and redeploy; users may need to sign in again. To rotate database credentials, update both pooled and direct URLs for the same branch, redeploy, verify health, then revoke the old credential. Never place secrets in the repository or logs.

## 7. Custom domain

Add the chosen domain under Vercel project **Settings → Domains**, configure the DNS records Vercel displays, and wait for its TLS certificate. Choose one canonical origin (apex or `www`), update Production `BETTER_AUTH_URL` to that exact HTTPS origin, redeploy, and verify sign-in callbacks and redirects. See [Vercel domain deployment](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting-domains).

## 8. Staging environment

Staging is the Vercel **Preview** environment backed by its own Neon branch (never a copy of production data).

1. Create a long-lived Neon branch `staging` from an empty or synthetic-data parent, and use its pooled and direct URLs for Preview `DATABASE_URL` and `DIRECT_URL`.
2. Give Preview its own `BETTER_AUTH_SECRET`, Resend sandbox key and sender (or leave email unset to use the console adapter), a separate Supabase bucket, and `CAMPUSOS_FLAGS=*`.
3. Use one stable Preview origin (for example a Vercel branch domain for a `staging` git branch) as `BETTER_AUTH_URL`, because trusted origins are exact.
4. Apply migrations to the staging branch first (`npm run db:migrate` with the staging `DIRECT_URL`), then run the smoke checks in section 5 and the Playwright suite against it.
5. Seed only synthetic users in staging (`CAMPUSOS_ALLOW_SEED=true`, never in Vercel).

## 9. Migration policy

- Migrations are committed with the PR that needs them and are listed in the PR description. Agents never apply them to production; the owner runs `prisma migrate deploy`.
- Before merging a PR that adds `prisma/migrations`, run `npm run db:check` with the target `DIRECT_URL` in the shell. It is read-only and exits non-zero when a committed migration is pending or a recorded migration failed. Because a merge to `main` deploys to Production, never merge the PR before the migration is applied to the target database (Production included). The check must never receive production credentials in CI; use a staging database in CI or run it manually.
- Production migrations are run only by the owner, after a Neon branch snapshot, with `npm run db:migrate`; paste the `npx prisma migrate status` output (secrets removed) in the PR or issue.
- Prefer additive, backward-compatible changes (new tables, nullable or defaulted columns) so the previous deployment keeps working during rollout. Destructive changes (drops, renames, type changes) use expand, migrate, contract across at least two releases.
- Order: snapshot the production Neon branch, migrate staging and verify, migrate production, then promote the deployment.
- Never edit a migration that has been applied anywhere; add a new one.
- Rollback is forward repair first; Neon branch restore is the last resort (see section 6).

## 10. Feature flags

`CAMPUSOS_FLAGS` controls real features that depend on owner setup or are still being built (`signup`, `roleRequests`, `chat`, `media`). In production nothing is on until listed. A flag whose infrastructure is missing stays off even when listed: `signup` and `roleRequests` need Resend, `media` needs Supabase. News and Jelajah are always available and have no flag. Check flags in services with `isFlagEnabled` from `src/server/feature-flags.ts`.

## 11. Scheduled account purge

Accounts marked for deletion are removed 30 days after the request. Until a scheduler is set up, the owner runs `npm run user:purge-deleted` (with the production `DIRECT_URL`, see section 3) at least weekly; `-- --dry-run` makes no changes. Run it with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set: stored files are removed before the rows, an account whose file cannot be removed is kept and audited as `account.purge_failed` so the run can be retried, and the command exits non-zero when that happens. Run migration `20261209160000_account_deletion` before deploying this feature.

## 12. Re-provision the mobile OAuth client after Phase 2

Phase 2 added the OAuth scope `academic:write` (enrolling, QR check-in, consultation and final project actions from the app). After deploying, run `npm run auth:provision-mobile` (without `--check`) against the production database so the mobile client is allowed to request it, then `npm run auth:provision-mobile -- --check`. Users sign in again to grant the new scope.

## 13. Loading academic data with CSV import

Admins load data at **Impor CSV** (`/staff/impor`). Recommended order, one file per type, each checked with **Periksa (simulasi)** before **Impor sekarang**:

1. `semesters` (code, dates, KRS window; `active=true` deactivates the others)
2. `offerings` (classes with lecturer email, room, capacity and weekly meetings; lecturers must already have accounts with the lecturer role)
3. `enrollments` (students are identified by NPM, so they must have completed onboarding)
4. `grades` (`published=true` makes them visible to students) and `finance`

Download each template from the same page. Files are UTF-8 with a header row, at most 2 MB and 2000 rows; a single bad row means nothing is saved and the screen lists every problem with its line number. Re-importing the same file is safe (classes, semesters, finance with a `reference`, and grades update in place). Imports are audit logged as `import.completed`. Letter grades are derived from scores on the 4.0 scale unless a `letter` is given.

## 14. Enabling media and chat

1. Create a **private** Supabase Storage bucket (default name `campusos-files`) and set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `CAMPUSOS_STORAGE_BUCKET` in Vercel (server-side only, never `NEXT_PUBLIC_`). Without them the `media` flag stays off even if listed.
2. Deploy migrations `20261212100000_media` and `20261212120000_chat` (in that order; additive) to Preview first, then Production (see section 3).
3. Add `media` and `chat` to `CAMPUSOS_FLAGS`. Switch each on in Preview and send a test message and upload before Production.
4. Smoke check: upload a PNG at **Media**, open a direct chat from two accounts that share a class, and confirm a stranger gets 404 for the conversation.

## 15. Scheduled chat retention

Messages older than 12 months (and their attachment files) are deleted by `npm run chat:purge-old` (`-- --dry-run` reports the count only). Run it weekly with the production `DIRECT_URL`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set so files are removed from storage too; without storage variables the files are only marked deleted. Account deletion cascades to a person's messages, blocks and file records. `npm run user:purge-deleted` (section 11) removes that person's stored files from Supabase Storage before deleting the rows; it keeps and audits an account when a file cannot be removed and exits non-zero so it can be retried. Without Supabase variables, accounts that still have files are not purged. For an immediate erasure, run the purge after waiving the grace period and confirm the `media/<userId>/` prefix is empty.

## 16. Production promotion workflow (proposal)

Today every merge to `main` deploys directly to Production. That is how a deployment reached Production before its migrations were applied (#204). Proposed workflow for the owner to approve and configure in Vercel; the repository side is this documented proposal and the migration release gate in [RELEASING.md](RELEASING.md).

1. **Require an explicit promotion.** In Vercel → Project → Settings → Git, either set the Production Branch to a dedicated `production` branch that is only fast-forwarded after smoke checks, or keep `main` and promote each deployment manually (Deployments → Promote to Production). Preview deployments per PR stay automatic. Merge to `main` then no longer changes what users see.
2. **Preview database on a Neon branch.** Point Preview `DATABASE_URL` and `DIRECT_URL` at the long-lived Neon `staging` branch (already migrated, synthetic data only), never at the production branch.
3. **Required Preview environment variables** (Settings → Environment Variables → Preview): `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET` (different from Production), and `BETTER_AUTH_URL` (the exact stable HTTPS Preview origin, because trusted origins are exact). Optional per feature: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CAMPUSOS_STORAGE_BUCKET` (separate bucket), `RESEND_API_KEY`, `CAMPUSOS_EMAIL_FROM`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT=preview`, `CAMPUSOS_FLAGS=*`, `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
4. **Before promoting:** Web checks and E2E are green; `npm run db:check` is clean against Production (read-only, owner-run); every pending migration is applied (section 9); the smoke checks in section 5 pass on the Preview deployment.
5. **Rollback:** Instant Rollback stays available (section 6).

Vercel settings and environment variables are owner-only actions; agents document them and never change them.

