# Privacy, retention and UU PDP alignment

Working document for the owner and for legal review. It is not legal advice; have counsel review the privacy notice and terms before the public launch. The in-app notices are `/privacy` and `/terms`.

## Roles

CampusOS is operated by an individual (the owner), who acts as data controller. Processors: Vercel (hosting), Neon (database), Supabase (file storage), Resend (email), Cloudflare Turnstile (bot check), Sentry (errors, if configured). Contact for privacy requests: alfizilham@gmail.com.

## Data inventory and retention

| Data | Purpose | Legal basis | Retention |
|---|---|---|---|
| Name, email, username, role, password hash | Account and sign-in | Consent at registration, contract | Until deletion; deleted 30 days after the request |
| NPM, study program, cohort | Identify students in classes and imports | Consent, legitimate academic purpose | Same as account |
| Enrollments, grades, finance records, attendance, guidance | Academic features | Contract, institutional data loaded by admins | While the account exists; removed with the account |
| Tasks, submissions, announcements | Class work | Contract | While the account exists |
| Chat messages and attachments | Messaging | Consent, contract | 12 months, then deleted by the retention job; earlier if the account is deleted |
| Uploaded files | Library and submissions | Contract | Until deleted by the owner of the file or with the account |
| Reports and moderation decisions | Safety | Legitimate interest | 24 months with the audit log |
| Audit log (actor, action, target; no content) | Accountability and security | Legitimate interest | 24 months (`npm run audit:purge-old`) |
| Sessions, IP address, user agent | Security | Contract, legitimate interest | Session lifetime; expired session rows are not purged automatically yet (backlog) |
| Rate-limit counters | Abuse prevention | Legitimate interest | Short-lived (minutes) |
| API logs (no body, no tokens, no raw URLs) | Operations | Legitimate interest | Vercel log retention (about 1 to 30 days by plan) |
| Error reports (scrubbed) | Reliability | Legitimate interest | Sentry retention (about 90 days) |
| Email sent by the app | Verification, reset, notices | Contract | Resend retention (about 30 days) |

No analytics or advertising trackers are used. Data is not sold.

## Subject rights and how they are met

| Right (UU 27/2022) | How |
|---|---|
| Access and copy | Account page, section data: download a copy (`GET /api/v1/me/export`) |
| Correct | Profile and account pages; admins correct imported records on request |
| Delete / end processing | Account page: delete with a 30-day grace period; or email the privacy contact |
| Withdraw consent | Delete the account; notification preferences are adjustable in settings |
| Object, restrict, complain | Email the privacy contact; response within 3 x 24 hours, completion within 30 days |
| Breach notice | INCIDENT_RESPONSE.md (3 x 24 hours) |

## Children and sensitive data

CampusOS is for university students and staff; it does not knowingly collect data about children. Do not use it for health, religion or other specific data. Messages are not scanned or analysed.

## Cross-border processing

Vercel (region `sin1`), Neon, Supabase, Resend, Cloudflare and Sentry may process data outside Indonesia. The privacy notice says so; choose Singapore regions where available and review the processors' data-processing terms before launch.

## Open items for the owner

1. Confirm the privacy contact and whether a named person should be designated for data protection.
2. Legal review of `/privacy`, `/terms` and the breach notice template.
3. Sign data-processing terms with the processors above.
4. Schedule the retention jobs (RUNBOOKS.md).
