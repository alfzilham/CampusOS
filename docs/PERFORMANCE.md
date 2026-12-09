# Performance budget and load testing

## Client bundle budget (enforced in CI)

`npm run perf:budget` (run after `npm run build` in the Web checks job) measures the gzipped files in `.next/static`:

| Metric | Budget | Measured at Phase 6 |
|---|---|---|
| Total JavaScript | 700 KB | 546 KB |
| Largest JavaScript chunk | 100 KB | 70 KB |
| Total CSS | 30 KB | 11 KB |

Raising a budget needs a note in the PR explaining what grew. Totals cover every route; Next.js loads only the chunks a page needs.

## Targets for production

| Area | Target |
|---|---|
| Largest Contentful Paint on a mid-range Android phone over 4G | under 2.5 s |
| API read endpoints, p95 at the server | under 400 ms |
| API write endpoints, p95 at the server | under 800 ms |
| Error rate under normal load | under 1% |

Check LCP with Lighthouse on the staging deployment before beta (not automated).

## Load test

`scripts/load-test.mjs` is dependency free and drives a fixed concurrency for a fixed time, then reports requests per second, p50/p95/p99 and the error rate (5xx, 429 or network failure). It exits non-zero when p95 or the error rate exceed the limits.

```powershell
npm run perf:load -- --base https://staging.example --duration 60 --concurrency 30 --paths "/,/login,/api/health"
# Authenticated reads: copy a session cookie from a staging test account
npm run perf:load -- --base https://staging.example --concurrency 20 --paths "/api/v1/tasks,/api/v1/academic/enrollments,/api/v1/chat/conversations" --cookie "better-auth.session_token=..."
```

Rules: run it only against Staging or a Preview with the owner's approval, never against Production, and use a synthetic account. Rate limits will answer 429 under heavy load; that is counted as an error on purpose, so run the authenticated test below the limits or with a staging rate-limit multiplier.

Local smoke result (production build on a laptop, no database, public pages only, 10 concurrent clients, 8 s): about 1250 requests/s, p95 11 ms, 0 errors. That only proves the tool works; the real database-backed run on Staging is an owner-approved step before beta and is **not done yet**.

## Known performance notes

- The chat stream uses one open connection per viewed conversation (about one minute, then the browser reconnects); polling every 5 seconds is the fallback. Watch Vercel function duration and connection counts during the beta.
- Neon pooled connections are used for the app; run migrations through `DIRECT_URL` only.
