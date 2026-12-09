# CampusOS v2.0 Production Plan

Status: approved by the owner on 2026-12-09. Goal: CampusOS v2.0 is a real, safe, production product. No demo or prototype behavior remains in production paths.

## Decisions (approved)

1. Sign-up: self-service with a campus email address, mandatory email verification, forgot/reset password. Allowed domains are configurable (CAMPUSOS_ALLOWED_EMAIL_DOMAINS), not hard-coded.
2. Academic data lives inside CampusOS (not integrated with the campus system). Lecturers/admins enter or import data (CSV). Students read.
3. Roles: student, assistant, lecturer, admin. Elevated roles are never self-selected; admin grants them (approval flow).
4. Social and content features are built for real: Pesan (chat), Media, Berita, Jelajah.
5. Finance (Keuangan) is read-only records. No payment processing.

## Resolved decisions (2026-12-09)

- Email domains: accept any address whose domain is, or is a subdomain of, ac.id (Indonesian higher-education domain; registration requires institution documents). No per-university list. Configurable via CAMPUSOS_ALLOWED_EMAIL_DOMAINS (default: ac.id with subdomain matching), plus CAMPUSOS_EMAIL_DOMAIN_DENYLIST. Everyone registers as student; lecturer, assistant and admin are granted only by admin approval. Admin can create accounts manually for people without a campus email.
- Email provider: Resend behind an EmailService interface. Non-production uses a console/log adapter. Owner must provide a sending domain and RESEND_API_KEY; until then production sign-up stays behind a feature flag.
- File storage: Supabase Storage behind a StorageService interface, private bucket, signed URLs only. Server-side env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (never exposed to the client). Owner creates the Supabase project and bucket.
- Realtime for Pesan: polling plus SSE, no extra service; keep the transport behind an interface so it can be swapped later.
- Defaults until the owner says otherwise: privacy and support contact is alfizilham@gmail.com; message retention 12 months; audit log 24 months; deleted accounts purged after 30 days; monitoring owner is the repo owner.

## Owner-provided setup (agents must list what is missing, never block on it)

- Sending domain and RESEND_API_KEY.
- Supabase project, storage bucket, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
- Turnstile (or equivalent) site and secret keys.
- Firebase config for FCM (mobile).
- All secrets are set by the owner in Vercel; agents never see them.

## Phases

### Phase 0 - Foundations
- Email delivery service (interface + provider adapter, templates, bounce-safe).
- RBAC: roles, permission checks in services (not only UI), audit log table.
- Object storage adapter, realtime adapter, Sentry (or equivalent) with PII scrubbing.
- Staging environment (Neon branch + Vercel preview), migration policy, feature flags.
Exit: tests green, docs updated, staging works end to end.

### Phase 1 - Accounts and authentication
- Pages: sign up, verify email, forgot password, reset password, onboarding profile (NPM, study program, cohort).
- Account: change password/email, active sessions list and revoke, data export, account deletion.
- Bot protection (Turnstile or equivalent), rate limits, email-domain allow-list, enumeration-safe responses.
- Role request and admin approval flow.
- Mobile OAuth keeps working; docs/AUTHENTICATION.md updated.
Exit: a new student can sign up, verify, log in on web and mobile.

### Phase 2 - Academic data model
- Prisma models + migrations + API v1 + openapi.yaml: classes, enrollment (KRS), grades (KHS), attendance sessions and records (QR), RPS, course contract, academic calendar, academic consultation, final project, student card, finance records (read-only).
- Ownership and role checks on every endpoint. Pagination bounds. Zod validation.
Exit: contract tests for every endpoint; no endpoint leaks another user's data.

### Phase 3 - Role features
- Lecturer: class and roster management, QR attendance, task grading, RPS/contract editor, announcements.
- Assistant: lab attendance and schedule.
- Admin: users, roles/approvals, CSV import, moderation, news CMS, audit log viewer.
Exit: each role has an end-to-end flow covered by e2e tests.

### Phase 4 - Social and content
- Pesan: DM and class groups, realtime, report/block, moderation, retention.
- Media: upload with size/type limits, signed URLs, malware-safe handling.
- Berita: CMS by admin, categories, publish workflow.
- Jelajah: class catalog, search, join by code.
Exit: abuse cases tested (spam, oversized files, unauthorized access).

### Phase 5 - Mobile parity (Mobile Agent)
- Release hardening first (see mobile prompt), then screens for every module, sign-up handoff via system browser, new OAuth scopes, push notifications (FCM), offline-safe states.

### Phase 6 - Quality and security
- Unit, integration, e2e (Playwright), accessibility audit, performance budget, load test.
- Threat model, CSP, dependency audit, backup and restore drill, runbooks, incident process.
- Privacy: retention policy, deletion, UU PDP alignment, updated privacy/terms.

### Phase 7 - Launch
- Staging soak, limited beta, remove demo mode, fixtures, DemoPanel and FeatureGate from production code, tag v2.0.0, release notes.

## Working rules

- One issue and one PR per item; review, then squash-merge; release tag every 5 merged PRs. Follow AGENTS.md.
- Contract first: update docs/openapi.yaml before or with the API change. Mobile depends on it.
- Never print or commit secrets, .env, keystores, key.properties. Never run user:create, seed or migrations against the production database from an agent; the owner runs them.
- No destructive git (reset --hard, clean, force-push, branch -D, stash drop).
- Every feature ships with tests and doc updates. Windows local build uses: npm run build -- --webpack.
- Stop after each phase and report: merged PRs, tests, migrations the owner must run, env vars to set, risks.
- Do not use git worktrees. Work in the main project folder only. Only one agent works in the folder at a time. Start every session on a clean main (git switch main, git pull --ff-only); end every session with the working tree clean and checked out on main, all work pushed in PR branches.
- Never stop to ask about anything covered by "Resolved decisions". If something else is unclear, choose the safest reasonable default, record it in the PR description under "Assumptions", and continue.
