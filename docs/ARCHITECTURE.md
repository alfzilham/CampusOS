# ARCHITECTURE — CampusOS

## System overview

CampusOS is a Next.js web app and a versioned REST API (`/api/v1`) shared by the web client and the Flutter client. Every web screen reads the API; demo mode and fixtures were removed in v2.0.0 (`CAMPUSOS_DEMO_MODE=true` is now rejected at startup). Students and assistants use `/app`, lecturers and admins use `/staff`. Modules are described per phase below; the contract is `docs/openapi.yaml`.

```mermaid
flowchart LR
  Browser[Next.js web UI] -->|Cookie session| Routes[Next.js route handlers]
  Mobile[Flutter client] -->|OAuth Bearer + PKCE| Routes
  Routes --> Controllers[src/server/controllers]
  Controllers --> Services[src/server/services]
  Services --> Models[src/server/models]
  Models --> Prisma[Prisma 7]
  Prisma --> DB[(PostgreSQL / Neon)]
```

## MVC and structure

| Layer | Location | Responsibility |
|---|---|---|
| Model | `prisma/schema.prisma`, migrations, seed; `src/server/models/` | Persistence, query scoping, domain schemas and DTO mapping. |
| Service | `src/server/services/` | Business rules and actor authorization, independent of HTTP. |
| Controller | `src/server/controllers/` | Validate request input, call services, map errors and envelopes. |
| Routes | `src/app/api/v1/**/route.ts` | Thin Next.js HTTP adapters. |
| View | `src/views/`, `src/components/`, `src/layouts/` | UI composition; no database or secret access. |
| Shared UI helpers | `src/lib/` | API clients, app state, in-app docs, SEO and navigation. Fixtures and browser demo state were removed in v2.0.0. |

Server modules that touch secrets, auth or Prisma import `server-only`. Prisma is instantiated lazily with the Prisma 7 PostgreSQL driver adapter. Route handlers run in the Node.js runtime.

## Authentication and authorization

Better Auth (1.7.x, see `package.json`) is the shared identity/session layer. Self-service registration for campus (ac.id) email addresses is available on the web behind the `signup` flag, with mandatory email verification, password reset, Turnstile and enumeration-safe responses (see ARCHITECTURE.md); it stays disabled in production until the owner configures email and bot protection. Email or username (the existing login form labels this as email/NIM) can identify a provisioned account. Password hashing uses Better Auth's built-in scrypt implementation; login attempts are rate-limited in the database. Role is reloaded from the database for each protected resource request; the accepted roles are `student`, `assistant`, `lecturer` and `admin`. Permissions are defined centrally in `src/server/rbac.ts` and enforced in services with `requirePermission`; elevated roles are granted only by an admin or a trusted operator, never self-selected. Privileged actions are recorded in the `audit_log` table through `src/server/services/audit-service.ts`, which redacts credentials and personal identifiers and purges events older than 24 months.

Web uses an HttpOnly, SameSite=Lax session cookie, Secure in production. Better Auth validates trusted origins for its mutation endpoints. Cookie-authenticated mutations are checked against the configured application origin. Staff endpoints and several student writes are web-session only (pseudo-scope `staff:web`); only the actions listed under `academic:write` in the academic section are available to mobile tokens.

Mobile uses OAuth authorization code with PKCE for a public native client, then Bearer access tokens and rotating refresh tokens. Access tokens last 10 minutes; refresh tokens last 30 days. `GET /api/v1/me` requires `profile:read`; task endpoints require `tasks:read`; schedule and class endpoints require `schedule:read`; academic module metadata requires `academic:read`; notification reads and updates require `notifications:read` and `notifications:write`. The resource server verifies issuer, audience, JWT type, authorized party, and required scope, then reloads the user and role from PostgreSQL. JWT verification is local, so a revoked mobile access token can remain accepted until its remaining lifetime expires (up to 10 minutes). Refresh-token revocation does not immediately invalidate an already issued access JWT.

Consent shows the registered client name, redirect URI, and scopes. Trusted operators can still create accounts, assign roles (including `admin`) and reset passwords through the local CLI documented in `ARCHITECTURE.md`; other elevated roles are granted through the admin-approved role request flow. Identity proofing and account recovery policy still need owner decisions. The Android OAuth client can be provisioned with `npm run auth:provision-mobile`; `--check` verifies client ID, public/native status, PKCE, scopes, grants, resource link, and exact redirect `com.campusos.app:/oauth2redirect` without modifying it.

## Data and API

API resources live under `/api/v1`; OAuth protocol endpoints use Better Auth's protocol response shapes. CampusOS REST endpoints use `{ data, meta: { requestId, pagination? } }` and `{ error: { code, message }, meta: { requestId } }`, with `Cache-Control: no-store`. List endpoints use page/limit pagination. Task reads always include the authenticated owner's ID in their SQL query; a task owned by another account is indistinguishable from a missing task (404). Schedule term, course, and event reads pass the authenticated owner's ID into the query; composite foreign keys also keep courses and events attached to terms and courses owned by the same user.

The API surface is defined by [openapi.yaml](openapi.yaml) (115 paths at shelving time; `tests/openapi-contract.test.ts` fails when a route and the spec drift apart). Route groups under `src/app/api/v1/`: `me` (profile, export, deletion, finance, student card, notification preferences, role requests), `tasks`, `schedule`, `classes`, `notifications`, `academic` (catalog, KRS, grades, attendance, consultations, final project, calendar), `lecturer`, `assistant`, `admin`, `chat`, `media`, `news`, `reports`, `public-config`, `health` and `auth`. Task list reads accept optional inclusive `dueFrom` and exclusive `dueTo` filters; event reads require an inclusive `from` and exclusive `to`. Task status DTOs are `assigned`, `not-submitted`, and `done`. Notification links are returned only as same-origin application paths under `/app`; announcements, assignments and grades create in-app notifications. Academic module catalog records (`GET /api/v1/academic/modules`) are shared product metadata whose destinations remain placeholders: no official campus integration exists.

## Academic data model (Phase 2)

Academic data lives in CampusOS and is entered by staff; students read. Shared tables: `semester`, `class_offering` (+ `class_meeting`), `enrollment` (KRS), `grade`, `attendance_session` / `attendance_record`, `rps`, `course_contract`, `calendar_event`, `consultation`, `final_project` (+ log), `finance_record`, and `student_profile.advisorId`. All endpoints are in [openapi.yaml](openapi.yaml) under the `Academic` tag; `tests/openapi-contract.test.ts` fails if a route and the spec drift apart.

Authorization model for these endpoints:

- **Student-owned records** (KRS, grades, attendance, finance, consultations, final project, student card): the owner id always comes from the session, never from the request; another user's record is a 404. Students and assistants only (`enrollment:self`).
- **Shared reads** (semesters, class catalog, calendar): any authenticated user; join codes are never returned.
- **Class documents** (RPS, contract): the class lecturer, admins and enrolled students.
- **Staff writes** (open attendance sessions, edit RPS/contract, advise, supervise, assign advisors, manage the calendar) use the pseudo-scope `staff:web`, which no access token carries, so they work only with a web session; services additionally check role and assignment.
- **Mobile-capable actions** use `academic:write`: enroll or drop, QR check-in, request or cancel a consultation, propose a final project and log guidance. Grades are visible only once `published`.
- KRS rules: window per semester, 24 SKS cap, one section per course, capacity checked in a serializable transaction. Attendance QR tokens are HMAC-signed and rotate every 30 seconds.

`tests/openapi-contract.test.ts` and `e2e/academic-api.spec.ts` (two students, two lecturers, an admin against Postgres) are the Phase 2 gates for contract and data isolation.

Since Phase 7 the class and schedule endpoints (`/api/v1/classes`, `/api/v1/schedule/*`) read the shared model: classes the person is enrolled in, teaches or assists in, with weekly meetings expanded over the semester in Asia/Jakarta time (`src/server/models/participation.ts`, `meeting-occurrences.ts`). The response shapes are unchanged for the mobile app; ids are now offering and semester ids. The legacy per-user tables `academic_term`, `course` and `schedule_event` are no longer read; they stay in the database until the owner confirms they can be dropped.

## Role features and the staff area (Phase 3)

Lecturers, assistants and admins work in `/staff` (own guard, `src/layouts/StaffLayout.tsx`, nav registry in `src/lib/staff.ts`); students and assistants also keep the `/app` shell. All staff endpoints use the pseudo-scope `staff:web`, which no access token carries, so they require a web session; services re-check role and assignment, and a disabled account (`user.disabledAt`) is treated as signed out everywhere.

| Role | Can do | Where |
|---|---|---|
| Lecturer | Own classes: settings and join code, roster by NPM, announcements, QR attendance with manual marks, assistants, assignments and grading, RPS and contract editors; academic advising and final project supervision | `/staff/kelas`, `/staff/bimbingan` |
| Assistant | Only assigned classes: run attendance, weekly lab schedule | `/staff/asisten` |
| Admin | Users (role, disable, invite, advisor), role approvals, final project supervisors, academic calendar, CSV import, news CMS, moderation reports, audit log | `/staff/pengguna` and siblings |

Rules worth knowing: another lecturer's class, session or assignment is a 404; admins cannot change themselves or other admins and `admin` is granted only by the operator CLI; assignments materialize a `Task` per enrolled student (late joiners included) so the existing task API is unchanged; announcements, assignments and grades create in-app notifications; every privileged change is audit logged and readable at `/staff/audit`.

News is plain text only (no HTML rendering). Reports can target `news`, `user`, `message` and `media`. CSV import supports `semesters`, `offerings`, `enrollments`, `finance` and `grades` with a mandatory dry run; see [WORKFLOW.md](WORKFLOW.md) for the runbook.

## Social and content (Phase 4)

**Pesan (chat).** Tables `conversation`, `conversation_member`, `message`, `user_block`. Direct chats are keyed by the sorted user pair and can only be opened between people who share an active class (student, assistant or lecturer); every class also has one group that exists lazily and is readable only by enrolled students, the lecturer and assigned assistants, so access ends the moment someone leaves the class. Admins cannot read chats; they see message text only through a report and can hide it (`message.hidden` audit event). Messages are plain text (2000 characters) with an optional attachment. Every message gets a global increasing `seq`; clients poll `GET .../messages?after=<seq>`, and `GET .../stream` (Server-Sent Events, web session only) lowers latency through an in-process transport. Because serverless instances do not share memory, polling is the source of truth and the transport can later be swapped (Redis, Ably) behind `RealtimeTransport`. Abuse controls: 15 messages per minute and per user, no identical message twice within 30 seconds, blocks in both directions (a blocked person's messages vanish for the blocker, including in groups), neutral 404 for anything you cannot see. Retention is 12 months (`npm run chat:purge-old`).

**Media.** Files go through `POST /api/v1/media` (multipart, 4 MiB because of the Vercel body limit; PDF, PNG, JPEG, WebP, plain text; content must match the declared type by magic bytes) into the private Supabase bucket via `StorageService`. Limits: 10 uploads per minute and 50 files per account. Files are never public: `GET /api/v1/media/{id}/url` returns a 5-minute signed URL after an access check (owner, lecturer of a class the file was submitted to, participants of the conversation it was sent in, or an admin while the file has an open report). Non-owner reads are audit logged. There is no antivirus scan on serverless; the strict allowlist, magic-byte check, attachment-only delivery from the storage origin and moderator takedown are the mitigations.

**Jelajah.** The catalog is the shared offering list for the active semester with search; enrolling still goes through the KRS rules (window, 24 SKS cap, capacity) either by offering or by join code. External sources (Kelas Merdeka, SPADA) remain out of scope until the owner approves a source.

Chat and media are behind the `chat` and `media` flags; `media` also needs the Supabase variables.

## Configuration and database

Copy `.env.example` to `.env.local` for local development and configure a PostgreSQL pooled `DATABASE_URL`, direct `DIRECT_URL`, and a 32-character-or-longer `BETTER_AUTH_SECRET`; startup validation rejects a missing value. Production also requires an HTTPS `BETTER_AUTH_URL`.

The 21 PostgreSQL migrations in `prisma/migrations/` are committed. At shelving time the owner had applied them to the Neon `production` branch (a backup branch `pre-v2-migrations-prod` was taken first) and to `staging`; verify the current state with `npm run db:check` before relying on this. `npm run db:migrate` deploys checked-in migrations. Seeding additionally requires `CAMPUSOS_ALLOW_SEED=true`, an existing synthetic student ID, and refuses Vercel Production. Retention, backup and incident procedures are in [PRD.md](PRD.md), [WORKFLOW.md](WORKFLOW.md), [WORKFLOW.md](WORKFLOW.md) and [WORKFLOW.md](WORKFLOW.md); the threat model is [ARCHITECTURE.md](ARCHITECTURE.md). The production domain, monitoring accounts and a real restore drill still need the owner (see CHECKPOINT.md).

## Mobile (Android)

> **Status note (shelving, 2026-12-26).** The paragraph below was written while the Android app was still a prototype. After the v2.0.0 work the app reads real data for chat, media, news, Jelajah, KRS and more, and has write actions (enroll or drop, QR check-in, consultations, final project, join class) behind `academic:write`. Server mode no longer falls back to fixtures, but a local demo mode (`--dart-define CAMPUSOS_DEMO_MODE`) still exists in `android/lib/core/`. On production, chat and media returned 404 because the `chat` and `media` flags were off, and check-in and join class were **not verified on a device**. Treat the older statements about demo-only modules as historical.

The Flutter project root is `android/`; it consumes profile, task, schedule, class, notification, and academic module metadata REST APIs using OAuth authorization code + PKCE and Bearer JWTs where the requested scope allows access. The mobile schedule client uses merged owner-scoped schedule endpoints. The API exposes the MyAcademic catalogue with `academic:read`, and Android `AuthService.oauthScopes` requests that scope; the existing mobile OAuth provisioning already allows it. Users may need to sign in again if their current token does not include the scope. Module destinations remain placeholders until official campus integrations are approved. Learning tools are local static previews with interactive quiz and flashcards; no AI, content upload, or learning-tools API is used. The Social screen intentionally shows no links until an official CampusOS account is verified. The installation help screen provides Android Chrome home-screen instructions and documents offline and update distribution limits; it has no simulated installer or update check. The documentation hub is bundled locally and searchable offline, including explicit prototype and API boundaries. The Android changelog also uses local searchable notes, identifies its content as prototype information, and is not synchronized with GitHub Releases. The account screen documents unconnected campus systems and secure token storage, resets only the local appearance preference, and signs out through the existing auth controller. The help screen searches bundled FAQs offline, links to local documentation, and validates a feedback simulation without sending or storing its message. Asisten lab routes check the authenticated profile role and use fictional read-only fixtures in demo mode; server mode reports the missing assistant assignment and attendance APIs. Feature code is organized by feature under `lib/features/`; shared routing, network, secure storage, configuration, theme, and errors live under `lib/core/`. API DTO fields follow `docs/openapi.yaml`; API responses are parsed through the documented `{ data, meta }` envelope. The app has an explicit local demo mode for fictional fixtures when the database is unavailable; it never treats demo actions or records as official. The Android Media library remains demo-only because owner-scoped file metadata, upload, and download endpoints are not available. Light and dark Android themes use theme-specific semantic colors, with widget tests measuring text contrast against WCAG AA's 4.5:1 threshold.

Dependencies are deliberately limited:

| Package | Purpose |
|---|---|
| `flutter_riverpod` | App state and dependency injection. |
| `go_router` | Deep-linkable feature routes and auth redirects. |
| `dio` | REST requests, bearer attachment, and one-time refresh/retry on 401. |
| `flutter_secure_storage` | Encrypted platform storage for access, refresh, expiry, and ID tokens. |
| `flutter_appauth` | System browser OAuth authorization-code flow with PKCE and token refresh. |
| `intl` | Indonesian date/number formatting in Asia/Jakarta. |
| `mocktail` (dev) | Isolated repository/widget tests. |
| `yaml` (dev) | Contract tests read OpenAPI component schemas from this repository. |
| `integration_test` (Flutter SDK, dev) | Runs end-to-end navigation checks on an Android emulator. |
| `shared_preferences` | Stores non-sensitive local UI preferences such as the selected appearance mode. |
| `flutter_launcher_icons`, `flutter_native_splash` (dev) | Generate Android adaptive launcher assets and native splash from `assets/branding/logo-mark.png`. |

DTOs use small handwritten `fromJson` parsers to avoid code generation and keep fields visible beside the OpenAPI contract. Build-time configuration uses `API_BASE_URL`, `CAMPUSOS_OAUTH_CLIENT_ID`, and `CAMPUSOS_DEMO_MODE` dart-defines. The emulator development URL is `http://10.0.2.2:3000`; cleartext is allowed only for that host in the Android debug network security config. Release builds must use HTTPS. The public application ID is `com.campusos.app` because no product domain was present in the repository; confirm before first store publication. Configure release signing locally in `android/android/key.properties` (release builds fail without it; there is no debug-signing fallback) and an untracked keystore; neither is committed.

### Struktur dan aliran fitur Android

Flutter root proyek adalah `android/`. `lib/main.dart` menginisialisasi locale `id_ID`, memulihkan sesi, lalu merender `MaterialApp.router` di bawah Riverpod. `app_router.dart` menetapkan redirect auth, `ShellRoute`, deep-link route dan shell navigasi utama.

```text
lib/
  core/       config, network, storage, router, theme, error, async widgets
  features/   feature/{data,domain,presentation}
```

`presentation` berisi screen dan controller/provider state, `data` mengakses repository/API atau fixture, dan `domain` berisi model/aturan sederhana. Model JSON manual mengikuti schema dan envelope `{ data, meta }` pada `docs/openapi.yaml`. Fitur baru mengikuti struktur feature-first dan tidak mengimpor API server web ke aplikasi Flutter.

Provider `apiClientProvider` membuat Dio dengan base `/api/v1`. `CampusAuthInterceptor` menambahkan Bearer token dan mencoba refresh paling banyak sekali untuk request 401. Repository fitur memetakan response ke model; screen mengonsumsi repository/provider agar rendering tidak membuat request HTTP langsung. Error transport/kontrak dipetakan ke `AppError` dan state widget bersama di `core/widgets/async_panel.dart` bila sesuai.

Catatan untuk Android: mode demo web sudah dihapus di v2.0.0; mode demo aplikasi Android masih dipilih lewat `--dart-define CAMPUSOS_DEMO_MODE` dan merupakan wewenang Mobile Agent. Fixture hanya untuk contoh, bukan fallback saat API gagal. Sebagian fitur tetap demo-only walaupun app sedang server mode; fitur tersebut perlu menampilkan ketiadaan data/API dengan jelas. Sebelum rilis produksi, perlu ada validasi startup yang menolak konfigurasi demo/HTTP, audit penggunaan fixture, serta uji bahwa satu akun/role tidak dapat mengakses data pihak lain.

### Dependensi dan konsekuensi

| Kelompok | Dependensi yang digunakan | Alasan / batas |
|---|---|---|
| UI dan locale | Flutter Material 3, `flutter_localizations`, `intl` | Native Android UI; locale Indonesia dan tanggal terformat di layer presentasi. |
| State dan routing | `flutter_riverpod`, `go_router` | Dependency injection/state dan deep links/redirect auth. |
| HTTP | `dio` | Timeout, query/body REST dan interceptor; repository tetap memiliki parsing kontrak. |
| OAuth dan penyimpanan sesi | `flutter_appauth`, `flutter_secure_storage` | System browser + PKCE dan penyimpanan token; aplikasi native adalah OAuth public client tanpa secret. |
| Preferensi lokal | `shared_preferences` | Opsi tema non-sensitif; jangan simpan token atau rekam akademik sensitif di sana. |
| Pengujian | `flutter_test`, `integration_test`, `mocktail`, `yaml` | Unit/widget, uji emulator dan pemeriksaan schema OpenAPI contoh. |
| Aset Android | `flutter_launcher_icons`, `flutter_native_splash` (tooling) | Ikon adaptif dan splash dari branding sumber. |

Dependensi codegen seperti Freezed/json_serializable tidak digunakan; model dan kontrak tetap eksplisit pada parser manual. Tambahkan library baru hanya jika kebutuhan produksi tidak layak dipenuhi oleh SDK atau dependensi yang sudah ada, lalu catat alasan dan implikasi keamanan/perawatan di sini.

### Batas produksi dan keputusan yang diperlukan

- Tidak ada kredensial campus, OAuth client secret, signing key, atau data mahasiswa di app. Client ID native boleh publik; akses tetap memerlukan PKCE, scope dan pemeriksaan server.
- Database/account provisioning, sumber data kampus yang sah, role provisioning, kebijakan retensi/penghapusan, bantuan pengguna, dan pemilik layanan harus tersedia sebelum mengganti demo dengan layanan nyata.
- Logout harus menghapus token lokal walau revoke gagal karena jaringan. Pastikan token tidak masuk crash/logging; aturan cache dan penghapusan data offline belum menjadi kebijakan umum.
- Release signing belum disetel dan belum ada pipeline distribusi, telemetry/crash monitoring, atau proses rollout/rollback production yang terdokumentasi. Petunjuk lokal ada di `android/README.md`; jangan menyimpan key di repo.
- API gaps yang perlu ditutup secara terpisah dijabarkan pada bagian produksi `docs/SPEC.md`; perubahan kontrak dibuat dan direview di web/API dahulu, lalu klien Android dimigrasikan dalam PR mobile terpisah.

### Decision log

| Topic | Decision |
|---|---|
| Web/API framework | Existing Next.js App Router; REST API prefix `/api/v1`. |
| Database | PostgreSQL, intended Neon host; Prisma 7.x with `@prisma/adapter-pg`. Prisma 7 is used because the selected Better Auth Prisma adapter does not support Prisma 8 yet. |
| Validation | Zod schemas for environment, academic module, notification, task, and schedule query input. |
| Authentication | Better Auth 1.7.x with username and OAuth provider plugins; same user/session store for web and mobile. |
| Password / rate limit | Built-in scrypt; database-backed limits, 5/minute for each email and username sign-in endpoint. |
| Mobile OAuth | Public native client, authorization code + PKCE, `profile:read`, `tasks:read`, `schedule:read`, `academic:read`, `academic:write`, `notifications:read`, and `notifications:write`, 10-minute JWT access and 30-day rotating refresh. |
| Demo | Removed on the web in v2.0.0 (`CAMPUSOS_DEMO_MODE=true` is rejected at startup). Only the Android app keeps an explicit local demo mode. |
| Account creation | Self-service with ac.id email domains (subdomains included), mandatory verification, everyone starts as `student`; elevated roles by admin approval. NPM is self-declared at onboarding (not verified against a campus system). |
| Official campus providers and data permissions | TBD (owner input needed); no external campus integration is implemented. |


## Authentication and session settings

_Merged from the former ARCHITECTURE.md._

CampusOS uses Better Auth with `BETTER_AUTH_URL` as its base URL. The trusted origin is derived from that URL, so set the public application URL correctly in each environment. Production requires an HTTPS URL. Browser cookies are HttpOnly and SameSite=Lax; Secure is enabled in production.

Self-service sign-up is available on the web only, behind the `signup` feature flag (see [Deployment](WORKFLOW.md)); production keeps it off until `CAMPUSOS_FLAGS` lists `signup`, Resend email is configured and a Turnstile secret exists. Operators can still provision accounts with the CLI, which creates verified accounts. Users authenticate with their email address or username.

### Self-service sign-up

- **Domain allow-list:** only addresses whose domain is, or is a subdomain of, an entry in `CAMPUSOS_ALLOWED_EMAIL_DOMAINS` (default `ac.id`) are accepted; `CAMPUSOS_EMAIL_DOMAIN_DENYLIST` blocks specific domains. The same check applies to email changes.
- **Role:** everyone registers as `student`. A role in the request is ignored. Lecturer, assistant and admin roles are granted only by admin approval or a trusted operator.
- **Verification:** sign-in is refused until the emailed link (valid 1 hour) is used. Resend is limited to 3 per minute.
- **Password reset:** request and reset links are valid 1 hour; resetting revokes all sessions.
- **Enumeration safety:** sign-up with an existing address and reset requests for unknown addresses return the same response as the success path, and email is sent after the response.
- **Bot protection:** Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`) is enforced on sign-up and password reset requests via the `x-captcha-response` header.
- **Rate limits (per minute):** sign-up 5, reset request 3, reset 5, resend verification 3, change password 5, change email 3, plus the sign-in limits below.
- **Web pages:** `/daftar`, `/verifikasi-email`, `/lupa-kata-sandi`, `/atur-ulang-kata-sandi`; after the first sign-in a new student is sent to `/app/onboarding` to enter NPM, study program and cohort (`PUT /api/v1/me/profile`, web session only). `GET /api/v1/public-config` tells clients whether sign-up is open.
- **Mobile:** the Android app hands sign-up and recovery to the system browser; OAuth sign-in with PKCE is unchanged.

### Lifetimes

- Browser sessions expire after 7 days. Better Auth refreshes the session expiry after a session has aged 24 hours, so active users continue their session while inactive sessions expire.
- OAuth access tokens expire after 10 minutes.
- OAuth refresh tokens expire after 30 days.

### Rate limits

Better Auth rate limits use database storage so limits are shared across serverless instances instead of living in one process's memory. The general limit is 100 requests per 60 seconds. Email sign-in and username sign-in each have a tighter limit of 5 attempts per 60 seconds.

### Account creation and password recovery

Self-service registration is gated by the `signup` flag (off in production at shelving time). An operator with access to the trusted application environment can create accounts or recover access from the repository root:

```powershell
npm run user:create -- --name "Student Name" --email student@example.edu --username student --role student
npm run user:set-password -- --user-id <user-id>
npm run user:set-role -- --user-id <user-id> --role assistant
```

Supported roles are `student`, `assistant`, `lecturer` and `admin`. Elevated roles are granted here by trusted operators, or through the admin approval flow described below. The create and password reset commands generate a strong temporary password and print it once to the terminal. Deliver that password through a trusted private channel; never paste it into tickets, source control, or chat. The user can then sign in and change it in **Kelola akun → Ubah kata sandi**. A password change asks for the current password and ends other sessions.

Password reset links are sent through Resend when `RESEND_API_KEY` and `CAMPUSOS_EMAIL_FROM` are configured. At shelving time the sending domain was still being verified (DNS records pending), so production has no working email: until then password recovery is operator-assisted with `user:set-password`; share the generated temporary password out of band and ask the user to change it immediately. These commands are local operational scripts and do not add administrative HTTP endpoints. Run them only in an environment configured for the intended database.

### Account management

Signed-in users manage their account at **Kelola akun** (`/app/akun`):

- **Change password:** needs the current password and ends other sessions.
- **Change email:** only campus-domain addresses; a confirmation link goes to the current address first.
- **Active sessions:** list devices and end any session or all other sessions (Better Auth `listSessions`, `revokeSession`, `revokeOtherSessions`).
- **Data export:** `GET /api/v1/me/export` downloads the account's data as JSON and is audit-logged.
- **Account deletion:** `POST /api/v1/me/deletion` with the current password ends all sessions and schedules permanent deletion after 30 days; `DELETE /api/v1/me/deletion` cancels. Owners (or a scheduled job) run `npm run user:purge-deleted` to permanently delete expired accounts; `-- --dry-run` lists nothing and deletes nothing. Audit entries keep only the pseudonymous user id.

### Role requests and approval

Elevated roles are never self-selected. A student files a request for `assistant` or `lecturer` at **Kelola akun → Ajukan peran** (`POST /api/v1/me/role-requests`, behind the `roleRequests` flag; one pending request per account). An admin reviews `GET /api/v1/admin/role-requests` and decides with `POST /api/v1/admin/role-requests/{id}/decision`. Approval updates the role in the same transaction, is audit-logged (`role_request.created|approved|rejected`) and emails the requester. Admins cannot decide their own request, and `admin` cannot be requested: it is granted only by a trusted operator with `npm run user:set-role`. These endpoints are web-session only; the admin review screen is at `/staff/persetujuan`.

### Admin account management

Admins manage accounts at `/staff/pengguna`: change a role (student, assistant, lecturer), disable or enable an account (disabling ends every session and blocks sign-in), assign a student's academic advisor, and invite people without a campus email. An invited account is created verified with no usable password; the person is emailed a link to `/lupa-kata-sandi` and chooses their own password. Admins cannot change themselves or other admins, and `admin` is never assignable in the UI or API; use `npm run user:set-role -- --role admin`.


## Web security defaults

_Merged from the former ARCHITECTURE.md. The root ARCHITECTURE.md (vulnerability reporting) is separate and stays._

Authentication, session, and rate-limit settings are documented in [ARCHITECTURE.md](ARCHITECTURE.md).

### Response headers and CSP

The web app sends HSTS, `X-Content-Type-Options: nosniff`, a strict referrer policy, a restrictive Permissions Policy, and both `X-Frame-Options: DENY` and `frame-ancestors 'none'` on every route. The Content Security Policy is enforced (`Content-Security-Policy`, since Phase 6; e2e fails on any browser violation on the main pages). `script-src` still allows `'unsafe-inline'` because Next.js emits inline bootstrap scripts; moving to nonces is a tracked hardening item. `upgrade-insecure-requests` is added in production only. The only third-party origin allowed is `https://challenges.cloudflare.com` (Turnstile script, frame and verification requests, used on sign-up and password reset pages).

### CORS

Browser API requests use the same origin as the CampusOS web app. The API does not send `Access-Control-Allow-Origin` and does not allow wildcard origins. The Android client uses native HTTP requests, which do not use browser CORS checks, so it needs no CORS exception. If a future browser client must use another origin, approve that exact origin and add a narrow route-specific policy; never use `*`.

### Abuse controls for chat and media (Phase 4)

| Threat | Control |
|---|---|
| Spam and floods | 15 messages per minute and per account, identical messages rejected for 30 seconds, 10 uploads per minute, 50 files per account, report limit of 20 open reports per person |
| Harassment | Per-person blocks (both directions), report from any message, admin hide/restore with audit trail, accounts can be disabled |
| Unauthorized reads | Conversations and files return 404 unless the caller is a member, class participant, owner, submission lecturer or (for files) an admin with an open report; staff and stream endpoints are web-session only |
| Hostile uploads | 4 MiB limit, type allowlist, magic-byte check, sanitized names, server-generated storage keys, private bucket, signed URLs valid 5 minutes, no inline rendering from the app origin |
| Content injection | Messages, news and file names are plain text rendered by React, never as HTML |
| Data retention | Messages deleted after 12 months, deleted accounts purged after 30 days, audit log kept 24 months |


### Dependencies

CI runs `npm audit --omit=dev --audit-level=high` and fails on high or critical advisories in production dependencies. Dependabot (`.github/dependabot.yml`) opens weekly update PRs for npm and GitHub Actions; security updates are reviewed and merged within 7 days for high severity, 30 days otherwise.


## Threat model

_Merged from the former ARCHITECTURE.md._

Scope: the CampusOS web app and API (Next.js on Vercel, Neon PostgreSQL, Supabase Storage, Resend, Turnstile, optional Sentry) and the OAuth client used by the Android app. Method: list assets and entry points, then walk STRIDE per entry point. Reviewed at Phase 6; revisit whenever a new integration, role or data type is added.

### Assets

| Asset | Why it matters |
|---|---|
| Student records (NPM, enrollments, grades, finance, guidance) | Personal data under UU PDP; integrity matters for grades |
| Accounts, sessions, OAuth tokens | Account takeover exposes everything above |
| Private messages and uploaded files | Sensitive personal content |
| Role assignments and the audit log | Privilege escalation and accountability |
| Secrets (database URLs, `BETTER_AUTH_SECRET`, Supabase service key, Resend key, Turnstile secret) | Full compromise |

### Trust boundaries and actors

Anonymous visitor, student, assistant, lecturer, admin, mobile app (bearer token), operator with CLI access, third-party services. Roles are enforced in services (`src/server/rbac.ts`), never only in the UI.

### Threats and controls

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

### Backlog from this review

1. Multi-factor authentication for staff and admin accounts (proposal: [SPEC.md](SPEC.md)).
2. CSP nonces to drop `'unsafe-inline'` from `script-src`.
3. Scheduled jobs (purge, retention) on a scheduler instead of manual runs.
4. Webhook handling for email bounces and complaints.
5. Penetration test by a third party before the public launch ([WORKFLOW.md](WORKFLOW.md)).


## Performance budget

_Merged from the former WORKFLOW.md. The load-test procedure is also referenced from WORKFLOW.md._

### Client bundle budget (enforced in CI)

`npm run perf:budget` (run after `npm run build` in the Web checks job) measures the gzipped files in `.next/static`:

| Metric | Budget | Measured at Phase 6 |
|---|---|---|
| Total JavaScript | 700 KB | 546 KB |
| Largest JavaScript chunk | 100 KB | 70 KB |
| Total CSS | 30 KB | 11 KB |

Raising a budget needs a note in the PR explaining what grew. Totals cover every route; Next.js loads only the chunks a page needs.

### Targets for production

| Area | Target |
|---|---|
| Largest Contentful Paint on a mid-range Android phone over 4G | under 2.5 s |
| API read endpoints, p95 at the server | under 400 ms |
| API write endpoints, p95 at the server | under 800 ms |
| Error rate under normal load | under 1% |

Check LCP with Lighthouse on the staging deployment before beta (not automated).

### Load test

`scripts/load-test.mjs` is dependency free and drives a fixed concurrency for a fixed time, then reports requests per second, p50/p95/p99 and the error rate (5xx, 429 or network failure). It exits non-zero when p95 or the error rate exceed the limits.

```powershell
npm run perf:load -- --base https://staging.example --duration 60 --concurrency 30 --paths "/,/login,/api/health"
# Authenticated reads: copy a session cookie from a staging test account
npm run perf:load -- --base https://staging.example --concurrency 20 --paths "/api/v1/tasks,/api/v1/academic/enrollments,/api/v1/chat/conversations" --cookie "better-auth.session_token=..."
```

Rules: run it only against Staging or a Preview with the owner's approval, never against Production, and use a synthetic account. Rate limits will answer 429 under heavy load; that is counted as an error on purpose, so run the authenticated test below the limits or with a staging rate-limit multiplier.

Local smoke result (production build on a laptop, no database, public pages only, 10 concurrent clients, 8 s): about 1250 requests/s, p95 11 ms, 0 errors. That only proves the tool works; the real database-backed run on Staging is an owner-approved step before beta and is **not done yet**.

### Known performance notes

- The chat stream uses one open connection per viewed conversation (about one minute, then the browser reconnects); polling every 5 seconds is the fallback. Watch Vercel function duration and connection counts during the beta.
- Neon pooled connections are used for the app; run migrations through `DIRECT_URL` only.
