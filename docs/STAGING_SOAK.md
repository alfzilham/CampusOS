# Staging soak checklist

Run the release candidate on Staging for at least one week before the limited beta (RELEASING.md). Staging is the Vercel Preview environment backed by its own Neon branch; never copy production data into it.

## 1. Prepare

- [ ] Neon `staging` branch migrated (`npm run db:migrate` with the staging `DIRECT_URL`) and `npm run db:check` clean.
- [ ] Preview environment variables set: `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, HTTPS `BETTER_AUTH_URL`, and the optional keys for the features under test (Supabase, Resend sandbox, Sentry, Turnstile test keys).
- [ ] One stable Preview origin is used, because trusted origins are exact.
- [ ] `CAMPUSOS_FLAGS` enables the modules under test; `CAMPUSOS_ALLOW_SEED` is never set in Vercel.
- [ ] Synthetic accounts exist for student, assistant, lecturer and admin, with a class, an assignment, a chat and a few files.
- [ ] Deployment uses the release candidate commit; record it in the table below.

## 2. Daily checks (one row per day)

- [ ] `GET /api/health` and `GET /api/v1/health` return 200.
- [ ] Sentry (or Vercel logs) shows no new recurring 5xx; error rate under 1%.
- [ ] Function duration and database connections are flat (Neon dashboard, Vercel functions).
- [ ] 429 rate-limit count is expected; no legitimate flow is blocked.
- [ ] Sign-in, sign-out, password reset and email delivery work.
- [ ] `npm run chat:purge-old -- --dry-run` and `npm run user:purge-deleted -- --dry-run` run without errors.
- [ ] Storage upload and signed download work; no orphaned object growth visible in the bucket.

## 3. Role exercises (once during the soak)

- [ ] Student: sign-up with a synthetic `ac.id` address, verify, onboarding, KRS add/drop, QR check-in from the camera link, submit and view a grade, export data, request and cancel deletion.
- [ ] Assistant: lab schedule and attendance.
- [ ] Lecturer: roster, announcement, attendance session with QR, grade a submission, RPS and contract edits.
- [ ] Admin: role approval, CSV import dry run and commit, news publish, moderation hide/restore, audit log.
- [ ] Chat and media abuse cases: block, report, oversized upload, stranger gets 404.
- [ ] Android app against the staging API (Mobile Agent's scope): sign in through the system browser and exercise one read and one write.

## 4. Drills before exiting the soak

- [ ] Load test on Staging following PERFORMANCE.md (owner-approved; never Production). Record p50/p95/p99 and error rate.
- [ ] Restore drill following BACKUP_RESTORE.md against a branch of Staging. Record the time to restore.
- [ ] Roll back the Preview deployment once and confirm the previous version still works with the migrated schema.

## 5. Exit criteria

- No open blocker from the exercises above.
- Error rate, p95 latency and 429s within the PERFORMANCE.md targets for a week.
- Load test and restore drill recorded.
- Known limitations listed in the 2.0.0 release notes are unchanged or explained.

## Record

| Date | Environment | Commit | Result | Notes |
|---|---|---|---|---|
| (not yet performed: needs the owner's Staging environment) | | | | |
