# Releasing

## Web release

1. Merge reviewed changes to `main`; verify the required **Web checks** pass.
   - Release gate for migrations: if the PR adds `prisma/migrations`, the owner first confirms `npm run db:check` is clean against the target database and applies the migration (DEPLOYMENT.md section 9). A merge to `main` deploys immediately, so the schema must already be compatible.
2. Update `CHANGELOG.md` under `Unreleased` with user-facing changes. Once a release is approved, move those notes into a dated `X.Y.Z` section and update the app version only when the product version is intentionally changed.
3. Create an annotated SemVer tag (`vX.Y.Z`) on the reviewed commit and publish a GitHub Release using the matching changelog section. Do not create tags/releases as part of routine deployment preparation.
4. Deploy through Vercel and follow [Deployment](DEPLOYMENT.md), including database migration and smoke checks.

Git has tags `v1.0.0` through `v1.9.0`, but the GitHub Releases page currently has a published release only for `v1.0.0`. Detailed changelog notes for tags `v1.1.0`–`v1.9.0` are unavailable, so do not infer or backfill their contents from commit ranges.

## Android release

Android release signing and publication are a separate process. Do not publish a build until a production signing key, package identity, OAuth configuration, and store or APK distribution approval are verified. For an approved APK release, publish the APK asset and update `public/downloads/android.json` with its version, URL, byte size, SHA-256, minimum Android version, and release notes. Verify the public metadata and checksum against the exact uploaded artifact. Do not set a download URL before the signed artifact is available.

## Launch checklist

The 2.0.0 draft notes are in [RELEASE_NOTES_v2.0.0.md](RELEASE_NOTES_v2.0.0.md).

- Staging soak: run the release candidate on Staging with migrations and real configuration for at least one week; watch errors, function duration and rate-limit hits. Checklist: [STAGING_SOAK.md](STAGING_SOAK.md).
- Limited beta: invite one class (lecturer, assistant and students), collect issues through the support email, fix blockers.
- Run the restore drill and the staging load test (BACKUP_RESTORE.md, PERFORMANCE.md).
- Complete the Production environment setup and smoke checks in [Deployment](DEPLOYMENT.md).
- Have the Privacy and Terms drafts reviewed (PRIVACY_RETENTION.md lists the open items) before inviting real users.
- Verify the first admin account is provisioned securely and can rotate its temporary password.
- Confirm monitoring/alert ownership and a support contact before broad rollout.
- Keep Preview isolated from real student data.

## Recommended protection for `main`

These settings are documentation only. Apply them in GitHub repository settings after the CI workflows are available; this task does not change repository rules.

In **Settings → Rules → Rulesets**, create a branch ruleset targeting `main` with these options:

- Require a pull request before merging.
- Set required approving reviews to **0** so the repository owner can self-merge after completing the documented review.
- Require status checks to pass before merging, and select **Web checks**. This workflow runs for every pull request and covers lint, typecheck, tests, and build.
- Do not require **Android checks** as a universal status check. That workflow is path-filtered and does not run for unrelated web-only or documentation-only pull requests.

Do not require branches to be up to date unless the team later decides to accept the additional update requirement. No deployment or tag is part of this protection setup.
