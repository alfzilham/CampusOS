# Incident response

Owner of the process: the repository owner (default contact alfizilham@gmail.com). Keep this short enough to follow under stress.

## Severity

| Level | Examples | Target response |
|---|---|---|
| SEV1 | Personal data exposed or suspected, account takeover at scale, admin compromise, production data loss | Start within 1 hour |
| SEV2 | Login, chat or uploads down for most users, wrong grades shown, failed migration | Start within 4 hours |
| SEV3 | Single feature degraded, a few users affected | Next working day |

## Steps

1. **Detect and declare.** Anyone who suspects an incident tells the owner. The owner assigns a level and opens a private incident note (time, what was seen, who is handling it).
2. **Contain.** Pick the least destructive action that stops the harm: switch a feature flag off in `CAMPUSOS_FLAGS` and redeploy; disable affected accounts (`/staff/pengguna`); rotate the exposed secret (see RUNBOOKS.md); revoke sessions; roll back the deployment on Vercel.
3. **Preserve evidence.** Do not delete logs or rows. Export the relevant audit log entries and Vercel logs before changing anything. Never paste secrets or personal data into tickets or chat.
4. **Fix and verify.** Fix on a branch, test, deploy to Preview, then Production. Confirm the symptom is gone.
5. **Notify.** For SEV1 involving personal data, notify affected people and the supervisory authority as required by UU No. 27 Tahun 2022 (Perlindungan Data Pribadi): in writing, no later than 3 x 24 hours after discovery, stating which data, when, how it happened, what was done and who to contact. Legal review of the notice is recommended. For lower levels, post a short status note to users.
6. **Review.** Within 5 working days write a blameless review: timeline, root cause, what worked, actions with owners. Add missing tests, alerts or runbook steps. Update THREAT_MODEL.md if a new risk was found.

## Reporting a vulnerability

Reporters use GitHub private vulnerability reporting (see `SECURITY.md`). Acknowledge within 3 days, fix high severity within 14 days, and credit the reporter if they wish.
