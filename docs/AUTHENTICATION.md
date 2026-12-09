# Authentication and session settings

CampusOS uses Better Auth with `BETTER_AUTH_URL` as its base URL. The trusted origin is derived from that URL, so set the public application URL correctly in each environment. Production requires an HTTPS URL. Browser cookies are HttpOnly and SameSite=Lax; Secure is enabled in production.

Public email/password sign-up is disabled. Accounts are created by an administrator through the supported operations tooling; users authenticate with their provisioned email address or username.

## Lifetimes

- Browser sessions expire after 7 days. Better Auth refreshes the session expiry after a session has aged 24 hours, so active users continue their session while inactive sessions expire.
- OAuth access tokens expire after 10 minutes.
- OAuth refresh tokens expire after 30 days.

## Rate limits

Better Auth rate limits use database storage so limits are shared across serverless instances instead of living in one process's memory. The general limit is 100 requests per 60 seconds. Email sign-in and username sign-in each have a tighter limit of 5 attempts per 60 seconds.

## Account creation and password recovery

Public account registration is disabled. An operator with access to the trusted application environment can create accounts or recover access from the repository root:

```powershell
npm run user:create -- --name "Student Name" --email student@example.edu --username student --role student
npm run user:set-password -- --user-id <user-id>
npm run user:set-role -- --user-id <user-id> --role assistant
```

Supported roles are `student`, `assistant`, `lecturer` and `admin`. Elevated roles are granted only by trusted operators here (the admin approval flow arrives in Phase 1); the web UI for lecturer and admin lands in Phase 3. The create and password reset commands generate a strong temporary password and print it once to the terminal. Deliver that password through a trusted private channel; never paste it into tickets, source control, or chat. The user can then sign in and change it in **Kelola akun → Ubah kata sandi**. A password change asks for the current password and ends other sessions.

CampusOS has no configured email provider, so it cannot send password reset links. Password recovery is operator-assisted with `user:set-password`; operators should share the generated temporary password out of band and ask the user to change it immediately. These commands are local operational scripts and do not add administrative HTTP endpoints. Run them only in an environment configured for the intended database.
