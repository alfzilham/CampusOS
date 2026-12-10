# ARCHITECTURE — CampusOS

## System overview

CampusOS is a Next.js web app and a versioned REST API intended for the web client and a separate Flutter client. Explicit demo mode uses fixtures; server mode reads APIs only for migrated resources. The server foundation provides shared web/mobile identity, profile reads, and owner-scoped task, schedule, class, and notification resources, plus a read-only academic module catalog. In server mode, the web calendar reads schedule events and due tasks from the API; Android daily, semester, and weekly calendar views use owner-scoped APIs. Web class list, detail, and archive views use the class API, and the MyAcademic hub reads module metadata from the API. Module destinations remain placeholders because no official campus integrations are available. The web notification inbox and task list/detail read owner-scoped state through the API, but neither has a configured producer for new records; news remains demo-only until its source/editor policy is approved. Attendance simulations and assistant assignment examples are shown only in explicit demo mode; their server APIs are not implemented. Class participant rosters and attendance history await an approved data model and policy; the news source/editor policy is TBD.

```mermaid
flowchart LR
  Browser[Next.js web UI] -->|Cookie session| Routes[Next.js route handlers]
  Mobile[Flutter client] -->|OAuth Bearer + PKCE| Routes
  Routes --> Controllers[src/server/controllers]
  Controllers --> Services[src/server/services]
  Services --> Models[src/server/models]
  Models --> Prisma[Prisma 7]
  Prisma --> DB[(PostgreSQL / Neon)]
  Demo[Explicit demo mode] --> UI[Fixture based screens]
```

## MVC and structure

| Layer | Location | Responsibility |
|---|---|---|
| Model | `prisma/schema.prisma`, migrations, seed; `src/server/models/` | Persistence, query scoping, domain schemas and DTO mapping. |
| Service | `src/server/services/` | Business rules and actor authorization, independent of HTTP. |
| Controller | `src/server/controllers/` | Validate request input, call services, map errors and envelopes. |
| Routes | `src/app/api/v1/**/route.ts` | Thin Next.js HTTP adapters. |
| View | `src/views/`, `src/components/`, `src/layouts/` | UI composition; no database or secret access. |
| Shared demo/UI | `src/lib/` | Fixtures, browser demo state, docs and navigation. |

Server modules that touch secrets, auth or Prisma import `server-only`. Prisma is instantiated lazily with the Prisma 7 PostgreSQL driver adapter. Route handlers run in the Node.js runtime.

## Authentication and authorization

Better Auth 1.7.29 is the shared identity/session layer. Self-service registration for campus (ac.id) email addresses is available on the web behind the `signup` flag, with mandatory email verification, password reset, Turnstile and enumeration-safe responses (see AUTHENTICATION.md); it stays disabled in production until the owner configures email and bot protection. Email or username (the existing login form labels this as email/NIM) can identify a provisioned account. Password hashing uses Better Auth's built-in scrypt implementation; login attempts are rate-limited in the database. Role is reloaded from the database for each protected resource request; the accepted roles are `student`, `assistant`, `lecturer` and `admin`. Permissions are defined centrally in `src/server/rbac.ts` and enforced in services with `requirePermission`; elevated roles are granted only by an admin or a trusted operator, never self-selected. Privileged actions are recorded in the `audit_log` table through `src/server/services/audit-service.ts`, which redacts credentials and personal identifiers and purges events older than 24 months.

Web uses an HttpOnly, SameSite=Lax session cookie, Secure in production. Better Auth validates trusted origins for its mutation endpoints. Cookie-authenticated notification mutations also require an `Origin` matching the configured application origin; no other resource write endpoints are implemented.

Mobile uses OAuth authorization code with PKCE for a public native client, then Bearer access tokens and rotating refresh tokens. Access tokens last 10 minutes; refresh tokens last 30 days. `GET /api/v1/me` requires `profile:read`; task endpoints require `tasks:read`; schedule and class endpoints require `schedule:read`; academic module metadata requires `academic:read`; notification reads and updates require `notifications:read` and `notifications:write`. The resource server verifies issuer, audience, JWT type, authorized party, and required scope, then reloads the user and role from PostgreSQL. JWT verification is local, so a revoked mobile access token can remain accepted until its remaining lifetime expires (up to 10 minutes). Refresh-token revocation does not immediately invalidate an already issued access JWT.

Consent shows the registered client name, redirect URI, and scopes. Trusted operators can still create accounts, assign roles (including `admin`) and reset passwords through the local CLI documented in `docs/AUTHENTICATION.md`; other elevated roles are granted through the admin-approved role request flow. Identity proofing and account recovery policy still need owner decisions. The Android OAuth client can be provisioned with `npm run auth:provision-mobile`; `--check` verifies client ID, public/native status, PKCE, scopes, grants, resource link, and exact redirect `com.campusos.app:/oauth2redirect` without modifying it.

## Data and API

API resources live under `/api/v1`; OAuth protocol endpoints use Better Auth's protocol response shapes. CampusOS REST endpoints use `{ data, meta: { requestId, pagination? } }` and `{ error: { code, message }, meta: { requestId } }`, with `Cache-Control: no-store`. List endpoints use page/limit pagination. Task reads always include the authenticated owner's ID in their SQL query; a task owned by another account is indistinguishable from a missing task (404). Schedule term, course, and event reads pass the authenticated owner's ID into the query; composite foreign keys also keep courses and events attached to terms and courses owned by the same user.

The current API supports `GET /api/v1/me`, `GET /api/v1/tasks`, `GET /api/v1/tasks/{taskId}`, `GET /api/v1/schedule/{terms,courses,events}`, owner-scoped class list/detail reads, owner-scoped notification list/read-state updates, and the authenticated academic module catalog at `GET /api/v1/academic/modules` and `GET /api/v1/academic/modules/{slug}`. Academic module records are shared product metadata; their destinations remain placeholders without official campus integrations. Notification links are returned only as same-origin application paths under `/app`; no notification producer is configured yet. News list/detail APIs remain blocked on an approved source/editor policy. Task list reads accept optional inclusive `dueFrom` and exclusive `dueTo` filters; event reads require an inclusive `from` and exclusive `to`. The stable contract is [openapi.yaml](openapi.yaml). Task status DTOs are `assigned`, `not-submitted`, and `done`. No task write, attachment, comment, or submission endpoint exists.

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

News is plain text only (no HTML rendering). Reports can target `news`, `user`, `message` and `media`. CSV import supports `semesters`, `offerings`, `enrollments`, `finance` and `grades` with a mandatory dry run; see [DEPLOYMENT.md](DEPLOYMENT.md) for the runbook.

## Social and content (Phase 4)

**Pesan (chat).** Tables `conversation`, `conversation_member`, `message`, `user_block`. Direct chats are keyed by the sorted user pair and can only be opened between people who share an active class (student, assistant or lecturer); every class also has one group that exists lazily and is readable only by enrolled students, the lecturer and assigned assistants, so access ends the moment someone leaves the class. Admins cannot read chats; they see message text only through a report and can hide it (`message.hidden` audit event). Messages are plain text (2000 characters) with an optional attachment. Every message gets a global increasing `seq`; clients poll `GET .../messages?after=<seq>`, and `GET .../stream` (Server-Sent Events, web session only) lowers latency through an in-process transport. Because serverless instances do not share memory, polling is the source of truth and the transport can later be swapped (Redis, Ably) behind `RealtimeTransport`. Abuse controls: 15 messages per minute and per user, no identical message twice within 30 seconds, blocks in both directions (a blocked person's messages vanish for the blocker, including in groups), neutral 404 for anything you cannot see. Retention is 12 months (`npm run chat:purge-old`).

**Media.** Files go through `POST /api/v1/media` (multipart, 4 MiB because of the Vercel body limit; PDF, PNG, JPEG, WebP, plain text; content must match the declared type by magic bytes) into the private Supabase bucket via `StorageService`. Limits: 10 uploads per minute and 50 files per account. Files are never public: `GET /api/v1/media/{id}/url` returns a 5-minute signed URL after an access check (owner, lecturer of a class the file was submitted to, participants of the conversation it was sent in, or an admin while the file has an open report). Non-owner reads are audit logged. There is no antivirus scan on serverless; the strict allowlist, magic-byte check, attachment-only delivery from the storage origin and moderator takedown are the mitigations.

**Jelajah.** The catalog is the shared offering list for the active semester with search; enrolling still goes through the KRS rules (window, 24 SKS cap, capacity) either by offering or by join code. External sources (Kelas Merdeka, SPADA) remain out of scope until the owner approves a source.

Chat and media are behind the `chat` and `media` flags; `media` also needs the Supabase variables.

## Configuration, database and demo

Copy `.env.example` to `.env.local` for local development. Both `CAMPUSOS_DEMO_MODE` and `NEXT_PUBLIC_CAMPUSOS_DEMO_MODE` must match. Set both to `true` for the fixture prototype; production may use the demo only when that mode is explicitly selected. Disable demo mode only after configuring a PostgreSQL pooled `DATABASE_URL`, direct `DIRECT_URL`, and a 32-character-or-longer `BETTER_AUTH_SECRET`. Production server mode also requires an HTTPS `BETTER_AUTH_URL`.

The PostgreSQL migrations are committed, but have not been applied to a database in this environment because no Neon credentials were provided. `npm run db:migrate` deploys checked-in migrations. Seeding additionally requires `CAMPUSOS_ALLOW_SEED=true`, an existing synthetic student ID, and refuses Vercel Production. Retention, backup and incident procedures are in [PRIVACY_RETENTION.md](PRIVACY_RETENTION.md), [BACKUP_RESTORE.md](BACKUP_RESTORE.md), [RUNBOOKS.md](RUNBOOKS.md) and [INCIDENT_RESPONSE.md](INCIDENT_RESPONSE.md); the threat model is [THREAT_MODEL.md](THREAT_MODEL.md). Production domain, monitoring accounts and a real restore drill still need the owner.

## Decision log

## Mobile (Android)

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

Mode demo saat ini dipilih eksplisit melalui `CAMPUSOS_DEMO_MODE` di controller/repository fitur. Fixture hanya untuk contoh, bukan fallback saat API gagal. Sebagian fitur tetap demo-only walaupun app sedang server mode; fitur tersebut perlu menampilkan ketiadaan data/API dengan jelas. Sebelum rilis produksi, perlu ada validasi startup yang menolak konfigurasi demo/HTTP, audit penggunaan fixture, serta uji bahwa satu akun/role tidak dapat mengakses data pihak lain.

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

| Topic | Decision |
|---|---|
| Web/API framework | Existing Next.js App Router; REST API prefix `/api/v1`. |
| Database | PostgreSQL, intended Neon host; Prisma 7.10 with `@prisma/adapter-pg`. Prisma 7 is used because the selected Better Auth Prisma adapter does not support Prisma 8 yet. |
| Validation | Zod schemas for environment, academic module, notification, task, and schedule query input. |
| Authentication | Better Auth 1.7.29 with username and OAuth provider plugins; same user/session store for web and mobile. |
| Password / rate limit | Built-in scrypt; database-backed limits, 5/minute for each email and username sign-in endpoint. |
| Mobile OAuth | Public native client, authorization code + PKCE, `profile:read`, `tasks:read`, `schedule:read`, `academic:read`, `academic:write`, `notifications:read`, and `notifications:write`, 10-minute JWT access and 30-day rotating refresh. |
| Demo | Explicit, matching server/public flags; fixture mode does not connect to PostgreSQL. |
| Account creation | Self-service with ac.id email domains (subdomains included), mandatory verification, everyone starts as `student`; elevated roles by admin approval. NPM is self-declared at onboarding (not verified against a campus system). |
| Official campus providers and data permissions | TBD (owner input needed); no external campus integration is implemented. |
