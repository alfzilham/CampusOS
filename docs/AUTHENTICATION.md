# Authentication and session settings

CampusOS uses Better Auth with `BETTER_AUTH_URL` as its base URL. The trusted origin is derived from that URL, so set the public application URL correctly in each environment. Production requires an HTTPS URL. Browser cookies are HttpOnly and SameSite=Lax; Secure is enabled in production.

Public email/password sign-up is disabled. Accounts are created by an administrator through the supported operations tooling; users authenticate with their provisioned email address or username.

## Lifetimes

- Browser sessions expire after 7 days. Better Auth refreshes the session expiry after a session has aged 24 hours, so active users continue their session while inactive sessions expire.
- OAuth access tokens expire after 10 minutes.
- OAuth refresh tokens expire after 30 days.

## Rate limits

Better Auth rate limits use database storage so limits are shared across serverless instances instead of living in one process's memory. The general limit is 100 requests per 60 seconds. Email sign-in and username sign-in each have a tighter limit of 5 attempts per 60 seconds.
