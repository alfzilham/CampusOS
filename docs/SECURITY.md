# Web security defaults

Authentication, session, and rate-limit settings are documented in [AUTHENTICATION.md](AUTHENTICATION.md).

## Response headers and CSP

The web app sends HSTS, `X-Content-Type-Options: nosniff`, a strict referrer policy, a restrictive Permissions Policy, and both `X-Frame-Options: DENY` and `frame-ancestors 'none'` on every route. The Content Security Policy is enforced (`Content-Security-Policy`, since Phase 6; e2e fails on any browser violation on the main pages). `script-src` still allows `'unsafe-inline'` because Next.js emits inline bootstrap scripts; moving to nonces is a tracked hardening item. `upgrade-insecure-requests` is added in production only. The only third-party origin allowed is `https://challenges.cloudflare.com` (Turnstile script, frame and verification requests, used on sign-up and password reset pages).

## CORS

Browser API requests use the same origin as the CampusOS web app. The API does not send `Access-Control-Allow-Origin` and does not allow wildcard origins. The Android client uses native HTTP requests, which do not use browser CORS checks, so it needs no CORS exception. If a future browser client must use another origin, approve that exact origin and add a narrow route-specific policy; never use `*`.

## Abuse controls for chat and media (Phase 4)

| Threat | Control |
|---|---|
| Spam and floods | 15 messages per minute and per account, identical messages rejected for 30 seconds, 10 uploads per minute, 50 files per account, report limit of 20 open reports per person |
| Harassment | Per-person blocks (both directions), report from any message, admin hide/restore with audit trail, accounts can be disabled |
| Unauthorized reads | Conversations and files return 404 unless the caller is a member, class participant, owner, submission lecturer or (for files) an admin with an open report; staff and stream endpoints are web-session only |
| Hostile uploads | 4 MiB limit, type allowlist, magic-byte check, sanitized names, server-generated storage keys, private bucket, signed URLs valid 5 minutes, no inline rendering from the app origin |
| Content injection | Messages, news and file names are plain text rendered by React, never as HTML |
| Data retention | Messages deleted after 12 months, deleted accounts purged after 30 days, audit log kept 24 months |


## Dependencies

CI runs `npm audit --omit=dev --audit-level=high` and fails on high or critical advisories in production dependencies. Dependabot (`.github/dependabot.yml`) opens weekly update PRs for npm and GitHub Actions; security updates are reviewed and merged within 7 days for high severity, 30 days otherwise.
