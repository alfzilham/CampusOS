# CHECKPOINT - CampusOS

Written 2026-12-26 when the project was shelved. This is the single place to learn where things stand and how to pick the project back up. Statements come from the code on `main` and from the owner's notes; anything not checked is marked **unverified**.

## Status

- CampusOS is a Next.js 16 web app and a versioned REST API (`/api/v1`) plus a Flutter Android app in `android/` (`com.campusos.app`). Architecture: [ARCHITECTURE.md](ARCHITECTURE.md). Scope and decisions: [PRD.md](PRD.md). API contract: [openapi.yaml](openapi.yaml).
- The web/API product (v2 line) is built: accounts, academics, staff area, chat, media, news, CSV import, audit log, retention scripts. It was **never publicly launched**. The public version number restarts at `0.1.0` (release `v0.1.0`); the older `v1.x` tags and the old release were removed at shelving.
- Production runs at the Vercel project for `therealcampusos` on a Neon `production` branch. The 21 migrations were applied by the owner (backup branch `pre-v2-migrations-prod` taken first). A `staging` Neon branch exists. Re-check with `npm run db:check` before trusting this.
- Off in Production at shelving time: self-service sign-up (`signup` flag; needs email + Turnstile), role requests, `chat` and `media` flags (media also needs Supabase). Production therefore has no working email, so password recovery is operator-assisted.
- No APK has been published. `public/downloads/android.json` still says no build exists. Do not publish an APK or edit that file without the owner's approval.

## How to resume

1. Clone the repository and use Node.js 24.x (`engines` in `package.json`). Run `npm install`.
2. Restore the local-only files from the owner's backup folder (names listed below) and copy `.env.example` to `.env.local` for a fresh local setup. Never commit `.env`, keystores or `key.properties`.
3. Create a local PostgreSQL or Neon dev branch, set `DATABASE_URL`, `DIRECT_URL` and `BETTER_AUTH_SECRET` (32+ characters), then `npm run db:migrate`.
4. Run the checks from `CLAUDE.md`/`AGENTS.md`: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`. Android: from `android/`, `flutter pub get`, `flutter analyze`, `flutter test`, `flutter build apk --debug`.
5. Pick up the open GitHub issues titled `[Langkah NN]` in order. They are the list of work left before a public release.
6. For production and ops, follow the Operations part of [WORKFLOW.md](WORKFLOW.md). Production migrations, `user:*` commands, seeds and Vercel/Neon/DNS settings are always run by the owner, never by an agent.

## Backed up outside the repository (names only)

Kept in the owner's local archive folder `_Archive/CampusOS` (with `SHA256SUMS.txt` and `RESTORE.md`):

- `.env`, `android/android/key.properties`, `.claude/settings.json`
- `main.py`, `pyproject.toml`, `uv.lock`, `.python-version` (local Python tooling)
- `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/manifest.json` (regenerable with `graphify update .`)
- `skills-list.txt` (names of installed agent skills; the skills themselves are regenerable)
- `stash-patches/stash-0.patch` to `stash-9.patch` and `stash-list.txt` (the 10 local git stashes, kept as patches)
- `git/local-only-branches.bundle` (three `codex/mobile-*` branches that were never pushed; they are now on GitHub under the same names. A fourth local branch was only ahead by a merge commit that is already in `main`)

The Android release keystore (`campusos-release.jks`, alias `campusos`) lives outside the project folder on the owner's machine, with a second copy in the owner's Documents folder. It signs the Android app. **Never regenerate or replace it**; a different key breaks updates for installed apps. Its passwords are only in `key.properties`/the owner's password manager.

## Done

- Auth: Better Auth, sign-up with ac.id email and verification, reset, sessions, export, 30-day deletion, role requests, Turnstile, rate limits.
- Mobile OAuth (authorization code + PKCE); client `campusos-mobile` provisioned on production with `academic:write`.
- Academic model and APIs, staff area, CSV import, audit log, moderation, chat, media, news, Jelajah.
- Android: reads and write actions; bugs fixed (login `taskAffinity`, refresh `invalid_scope`, provisioning check script).
- CI: Web checks, E2E, Android checks; Dependabot weekly; `npm audit` gate.
- Docs consolidated into six core files plus this checkpoint.

## Unfinished or unverified

- **Unverified:** Android check-in QR and join-class on a real device; Pesan and Media on Production (flags off, returned 404 there); the load test, restore drill and staging soak were never run; Lighthouse LCP was never measured.
- **Owner setup pending:** email (Resend domain DNS records for the sending subdomain were being added at Hostinger and were not confirmed), Supabase private bucket, Turnstile keys, Firebase/FCM, Vercel Preview environment, first admin account and real academic data.
- **Product decisions pending:** MFA for staff/admin ([SPEC.md](SPEC.md)), legal review of `/privacy` and `/terms`, grade scale, scheduling of retention jobs (`user:purge-deleted`, `chat:purge-old`, `audit:purge-old`), Android publication.
- **Engineering backlog:** push-token endpoint for FCM (#277), API contract gaps from the Android audit (#269), class/attendance resources (#28), TypeScript 7 upgrade held in Dependabot PR #236, CSP nonces, email bounce handling, third-party pentest.
- **Known doc caveat:** the older tables in [SPEC.md](SPEC.md) and parts of [WORKFLOW.md](WORKFLOW.md) and [DESIGN.md](DESIGN.md) are prototype-era history and are labelled as such.

## Repository state at shelving

- Open Dependabot PRs were left open on purpose and are tracked in one issue.
- Stashes and local branches were not deleted; stashes are archived as patches, local-only branches are pushed to GitHub.
