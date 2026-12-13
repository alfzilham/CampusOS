# Threat model

Scope: the CampusOS web app and API (Next.js on Vercel, Neon PostgreSQL, Supabase Storage, Resend, Turnstile, optional Sentry) and the OAuth client used by the Android app. Method: list assets and entry points, then walk STRIDE per entry point. Reviewed at Phase 6; revisit whenever a new integration, role or data type is added.

## Assets

| Asset | Why it matters |
|---|---|
| Student records (NPM, enrollments, grades, finance, guidance) | Personal data under UU PDP; integrity matters for grades |
| Accounts, sessions, OAuth tokens | Account takeover exposes everything above |
| Private messages and uploaded files | Sensitive personal content |
| Role assignments and the audit log | Privilege escalation and accountability |
| Secrets (database URLs, `BETTER_AUTH_SECRET`, Supabase service key, Resend key, Turnstile secret) | Full compromise |

## Trust boundaries and actors

Anonymous visitor, student, assistant, lecturer, admin, mobile app (bearer token), operator with CLI access, third-party services. Roles are enforced in services (`src/server/rbac.ts`), never only in the UI.

## Threats and controls

| # | Threat (STRIDE) | Entry point | Controls | Residual risk |
|---|---|---|---|---|
| 1 | Credential stuffing, brute force (S) | Login, reset | Rate limits in the database, Turnstile on sign-up and reset, enumeration-safe responses, mandatory email verification, scrypt hashing via Better Auth | No MFA yet (see backlog) |
| 2 | Fake registration for privilege (S, E) | Sign-up, role request | Only ac.id emails (domain policy), role requests approved by an admin, `admin` only via operator CLI, audit log | Shared/forged ac.id mailboxes outside our control |
| 3 | Horizontal access to another student's data (I) | Every API | Owner-scoped queries, 404 for foreign ids, isolation tests per module, class membership checks for chat and files | New endpoints must follow the same pattern; e2e covers isolation |
| 4 | Vertical privilege escalation (E) | Staff and admin APIs | `requirePermission` in services, web-session-only pseudo scope for staff endpoints, admins cannot change themselves or other admins | Compromised admin account (mitigate with MFA backlog) |
| 5 | CSRF on cookie sessions (T) | State-changing routes | Same-origin check on mutations, SameSite cookies | None known |
| 6 | XSS and content injection (T, I) | Chat, news, files, names | React escapes all text, news and messages are plain text, strict CSP (enforced), no HTML rendering, file names sanitized | `script-src 'unsafe-inline'` remains (Next bootstrap); nonces backlog |
| 7 | Malicious file upload (T, D) | `POST /api/v1/media` | Size and type allowlist, magic-byte check, private bucket, signed 5-minute URLs, owner/participant access check, takedown | No antivirus scanning on serverless |
| 8 | Spam, harassment, flooding (D) | Chat, uploads, reports | Per-user rate limits, duplicate rejection, blocks, reports, admin hide, account disable | Coordinated multi-account abuse; mitigated by ac.id requirement |
| 9 | Denial of service (D) | Public pages, API | Vercel platform protection, rate limits, pagination caps, body size limits, bundle and load budgets | No dedicated WAF |
| 10 | Token theft from the mobile app (S, I) | OAuth PKCE client | System-browser PKCE flow, secure storage, scopes per resource, short-lived access tokens | Rooted devices |
| 11 | Repudiation of privileged actions (R) | Admin, grading, imports | Audit log with actor, action and target, PII scrubbed, 24-month retention | Operator CLI actions are logged by the host, not the app |
| 12 | Secret leakage (I) | Repo, logs, CI | `.env` untracked, secret scanning, logs scrub PII, env validation, no secrets in PRs | Human error; rotation runbook |
| 13 | Supply chain (T) | npm, GitHub Actions, CDN | Lockfile, `npm audit` gate in CI, Dependabot, no third-party CDN assets (removed jsDelivr stylesheet) | Transitive zero-days |
| 14 | Data loss or corruption (T, D) | Database, storage | Neon point-in-time recovery, migration policy (additive, preview first), restore drill procedure | Drill not yet performed on real infrastructure |
| 15 | Over-retention of personal data (I) | Messages, accounts, logs | 12-month message purge, 30-day account purge, 24-month audit retention | Jobs must be scheduled by the owner |

## Backlog from this review

1. Multi-factor authentication for staff and admin accounts (proposal: [MFA_PROPOSAL.md](MFA_PROPOSAL.md)).
2. CSP nonces to drop `'unsafe-inline'` from `script-src`.
3. Scheduled jobs (purge, retention) on a scheduler instead of manual runs.
4. Webhook handling for email bounces and complaints.
5. Penetration test by a third party before the public launch ([PENTEST_CHECKLIST.md](PENTEST_CHECKLIST.md)).
