# CampusOS 2.0.0 (draft release notes)

Status: **draft, not released.** Tag `v2.0.0` and publish the GitHub Release only after the staging soak and limited beta in the launch checklist below, and with the owner's approval (see [RELEASING.md](RELEASING.md)).

## Highlights

CampusOS is no longer a prototype. Every screen works on real data through the `/api/v1` API shared by the web and Android apps, and demo mode, fixtures and the demo panel are gone.

- **Accounts:** sign-up with a verified ac.id email, onboarding profile (NPM, study program, cohort), password reset, email change, active sessions, data export, account deletion with a 30-day grace period, admin-approved roles.
- **Academic:** semesters and classes, KRS with SKS and capacity rules, Jelajah catalog and join codes, schedules and calendar from weekly meetings, QR attendance with a camera link, KHS with IPS/IPK, student card, finance information, RPS, course contracts, academic calendar, consultation and final-project guidance.
- **Teaching:** staff area for lecturers, lab assistants and admins: rosters, announcements, attendance sessions, assignments with grading, RPS and contract editors, guidance inbox.
- **Administration:** users and roles, approvals, audit log, CSV import with dry run, news CMS, moderation reports.
- **Social and content:** direct and class-group chat with live updates, blocks and reports; file uploads with signed downloads and submission attachments; news.
- **Quality and security:** enforced CSP, rate limits, bot protection, audit logging, dependency audit gate, accessibility (axe) and abuse-case e2e tests, bundle budget, threat model, runbooks, incident response, backup procedure, UU PDP retention policy.

## Breaking changes

- `CAMPUSOS_DEMO_MODE=true` is rejected at startup. Remove `CAMPUSOS_DEMO_MODE` and `NEXT_PUBLIC_CAMPUSOS_DEMO_MODE` from every environment. Local development needs a PostgreSQL database.
- `/api/v1/classes` and `/api/v1/schedule/*` now read the shared academic model. Response shapes are unchanged, but ids are class-offering and semester ids; legacy per-user course data is no longer returned.
- The classroom attendance QR now encodes `https://<host>/app/absensi#t=<token>`. App scanners must read the `t` fragment value.
- The simulated study-tools page (`/app/alat-belajar`) was removed.

## Upgrade steps (owner)

1. Apply all pending migrations with `npm run db:migrate` on Preview, then Production (see DEPLOYMENT.md section 3).
2. Set the environment variables in DEPLOYMENT.md (Resend, Turnstile, Supabase, Sentry, `CAMPUSOS_FLAGS`), and delete the demo flags.
3. Re-provision the mobile OAuth client (`npm run auth:provision-mobile`).
4. Grant the first admin with `npm run user:set-role -- --role admin` and load data with the CSV import.
5. Schedule the retention jobs (RUNBOOKS.md).

## Known limitations

No automatic integration with campus systems; no MFA; no malware scanning of uploads; chat live updates are best effort (polling every 5 seconds is the source of truth); email and push delivery of notifications are not implemented; the Android app is updated separately.
