# Web security defaults

Authentication, session, and rate-limit settings are documented in [AUTHENTICATION.md](AUTHENTICATION.md).

## Response headers and CSP

The web app sends HSTS, `X-Content-Type-Options: nosniff`, a strict referrer policy, a restrictive Permissions Policy, and both `X-Frame-Options: DENY` and `frame-ancestors 'none'` on every route. The Content Security Policy is currently sent as `Content-Security-Policy-Report-Only` while browser violations are observed. Review violations before changing it to an enforced `Content-Security-Policy` header; the only third-party origin allowed is `https://challenges.cloudflare.com` (Turnstile script, frame and verification requests, used on sign-up and password reset pages).

## CORS

Browser API requests use the same origin as the CampusOS web app. The API does not send `Access-Control-Allow-Origin` and does not allow wildcard origins. The Android client uses native HTTP requests, which do not use browser CORS checks, so it needs no CORS exception. If a future browser client must use another origin, approve that exact origin and add a narrow route-specific policy; never use `*`.
