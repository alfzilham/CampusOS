# Authentication and session settings

CampusOS uses Better Auth with `BETTER_AUTH_URL` as its base URL. The trusted origin is derived from that URL, so set the public application URL correctly in each environment. Production requires an HTTPS URL. Browser cookies are HttpOnly and SameSite=Lax; Secure is enabled in production.

Self-service sign-up is available on the web only, behind the `signup` feature flag (see [Deployment](DEPLOYMENT.md)); production keeps it off until `CAMPUSOS_FLAGS` lists `signup`, Resend email is configured and a Turnstile secret exists. Operators can still provision accounts with the CLI, which creates verified accounts. Users authenticate with their email address or username.

## Self-service sign-up

- **Domain allow-list:** only addresses whose domain is, or is a subdomain of, an entry in `CAMPUSOS_ALLOWED_EMAIL_DOMAINS` (default `ac.id`) are accepted; `CAMPUSOS_EMAIL_DOMAIN_DENYLIST` blocks specific domains. The same check applies to email changes.
- **Role:** everyone registers as `student`. A role in the request is ignored. Lecturer, assistant and admin roles are granted only by admin approval or a trusted operator.
- **Verification:** sign-in is refused until the emailed link (valid 1 hour) is used. Resend is limited to 3 per minute.
- **Password reset:** request and reset links are valid 1 hour; resetting revokes all sessions.
- **Enumeration safety:** sign-up with an existing address and reset requests for unknown addresses return the same response as the success path, and email is sent after the response.
- **Bot protection:** Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`) is enforced on sign-up and password reset requests via the `x-captcha-response` header.
- **Rate limits (per minute):** sign-up 5, reset request 3, reset 5, resend verification 3, change password 5, change email 3, plus the sign-in limits below.
- **Web pages:** `/daftar`, `/verifikasi-email`, `/lupa-kata-sandi`, `/atur-ulang-kata-sandi`; after the first sign-in a new student is sent to `/app/onboarding` to enter NPM, study program and cohort (`PUT /api/v1/me/profile`, web session only). `GET /api/v1/public-config` tells clients whether sign-up is open.
- **Mobile:** the Android app hands sign-up and recovery to the system browser; OAuth sign-in with PKCE is unchanged.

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

## Account management

Signed-in users manage their account at **Kelola akun** (`/app/akun`):

- **Change password:** needs the current password and ends other sessions.
- **Change email:** only campus-domain addresses; a confirmation link goes to the current address first.
- **Active sessions:** list devices and end any session or all other sessions (Better Auth `listSessions`, `revokeSession`, `revokeOtherSessions`).
- **Data export:** `GET /api/v1/me/export` downloads the account's data as JSON and is audit-logged.
- **Account deletion:** `POST /api/v1/me/deletion` with the current password ends all sessions and schedules permanent deletion after 30 days; `DELETE /api/v1/me/deletion` cancels. Owners (or a scheduled job) run `npm run user:purge-deleted` to permanently delete expired accounts; `-- --dry-run` lists nothing and deletes nothing. Audit entries keep only the pseudonymous user id.

## Role requests and approval

Elevated roles are never self-selected. A student files a request for `assistant` or `lecturer` at **Kelola akun → Ajukan peran** (`POST /api/v1/me/role-requests`, behind the `roleRequests` flag; one pending request per account). An admin reviews `GET /api/v1/admin/role-requests` and decides with `POST /api/v1/admin/role-requests/{id}/decision`. Approval updates the role in the same transaction, is audit-logged (`role_request.created|approved|rejected`) and emails the requester. Admins cannot decide their own request, and `admin` cannot be requested: it is granted only by a trusted operator with `npm run user:set-role`. These endpoints are web-session only; the admin review screen arrives with the Phase 3 admin UI, so until then admins use the API directly.

## Admin account management

Admins manage accounts at `/staff/pengguna`: change a role (student, assistant, lecturer), disable or enable an account (disabling ends every session and blocks sign-in), assign a student's academic advisor, and invite people without a campus email. An invited account is created verified with no usable password; the person is emailed a link to `/lupa-kata-sandi` and chooses their own password. Admins cannot change themselves or other admins, and `admin` is never assignable in the UI or API; use `npm run user:set-role -- --role admin`.
