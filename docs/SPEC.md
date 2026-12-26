# SPEC — CampusOS

Kontrak API ada di [openapi.yaml](openapi.yaml) (sumber kebenaran; dijaga `tests/openapi-contract.test.ts`). Dokumen ini memuat perilaku modul, izin peran, dan riwayat migrasi.

> **Status (2026-12-26).** Tabel "Perilaku per modul", "Status migrasi" dan "Status mobile Android" di bawah ditulis saat proyek masih prototipe dengan mode demo; banyak baris yang menyebut "Belum ada API" atau "hanya demo" sekarang usang. Setelah v2.0.0 mode demo web hilang dan modul Pesan, Media, Berita, Jelajah, RPS, kontrak, presensi QR, KRS, nilai, bimbingan dan staf sudah punya API di `src/app/api/v1/` (lihat ARCHITECTURE.md). Tabel lama dipertahankan sebagai riwayat; gunakan `openapi.yaml` dan ARCHITECTURE.md untuk keadaan sekarang. Yang **belum diverifikasi**: perilaku di perangkat Android untuk check-in QR dan join kelas, serta Pesan/Media di Production (flag mati).

## Perilaku per modul (riwayat prototipe)

| Modul | Perilaku yang diminta | Batas atau validasi |
|---|---|---|
| Login | Masuk, keluar, sesi kedaluwarsa, return ke route app. | Demo menerima identitas fiktif; mode server memakai Better Auth untuk akun terprovisi, email/username (NIM), cookie web, dan OAuth native. Signup publik mati. |
| Tugas | Daftar, detail, tenggat, komentar dan lampiran. | Server mode memakai GET daftar/detail owner-scoped; demo mode tetap memakai fixture. Komentar, lampiran, unggahan, dan pengumpulan belum didukung API; aturan submission TBD. |
| Profil/akun | Lihat identitas, notifikasi, dan opsi akun. | Identitas dibaca dari `/api/v1/me`; preferensi notifikasi global/per kelas disimpan owner-scoped. Preferensi tampilan tetap lokal. Field identitas yang dapat diedit serta verifikasi TBD. |
| Jadwal/kalender | Agenda harian, filter semester, kalender mingguan dengan agenda per tanggal. | Zona waktu dan sumber jadwal resmi perlu disepakati; demo memakai Asia/Jakarta. |
| Kelas | Daftar, arsip, dan detail kelas. | Server mode memakai data milik akun; roster peserta dan presensi belum tersedia karena kebijakan data belum disetujui. |
| Absensi | Mode demo menampilkan simulasi status dan aksi tanpa menyimpan presensi. | Server mode belum memiliki API riwayat atau aksi presensi; layar simulasi hanya tersedia dalam demo. Kebijakan dan model data masih menunggu persetujuan. |
| Notifikasi | Daftar, status baca, dan deep link milik akun. | Server mode web membaca dan mengubah status baca melalui API owner-scoped; demo memakai fixture. Kanal push belum ditetapkan. |
| Berita | Daftar/detail konten. | Pemilik/editor dan sumber konten TBD. |
| Modul tersisa | Berita, presensi, RPS, kontrak, Jelajah, obrolan, media, dan fitur yang memerlukan kebijakan atau sumber eksternal. | Mode demo boleh memakai contoh berlabel; server mode menampilkan API/sumber yang belum tersedia dan tidak memakai fixture sebagai data akun. Alat belajar dan bantuan hanya menyediakan pratinjau lokal yang eksplisit. |

## Model domain konseptual

Ringkasan ini bukan schema database. Entitas yang tampak di fixture meliputi user/role, semester, course/class, jadwal, task, attendance, RPS/contract metadata, conversation/message, notification, news, media, preference, dan release/docs. Kunci, nullable fields, relasi, retensi, serta audit fields akan ditentukan pada Prisma schema dan migrasi.

## Izin peran

| Aksi | Mahasiswa | Asisten lab |
|---|---|---|
| Data profil, tugas, notifikasi milik sendiri | Milik sendiri | Milik sendiri |
| Data kelas yang terdaftar | Sesuai membership server | Sesuai membership server |
| Layar asisten | `RequireAssistant` guard menolak role selain asisten; data jadwal/presensi hanya tampil dalam demo | Guard berada di UI, bukan otorisasi data server. Endpoint assignment dan presensi asisten belum tersedia; setiap API baru wajib menegakkan role dan owner di server |
| Aksi administratif atau lintas-user | Tidak tersedia melalui HTTP API; operator menggunakan CLI lokal tepercaya | Tidak diberikan melalui endpoint kecuali role terpisah disetujui |

Guard UI bukan otorisasi. Endpoint data yang tersedia memeriksa sesi/scope, role, dan owner di server. Halaman bantuan, instalasi, dan publik bersifat statis atau memakai konten dokumentasi; halaman asisten server-mode menjelaskan bahwa API assignment/presensi belum tersedia dan tidak menampilkan fixture.

## API contract summary

REST memakai `/api/v1`; resource web menerima session cookie, sedangkan mobile memakai OAuth authorization code + PKCE dan Bearer JWT dengan scope `profile:read`, `tasks:read`, `schedule:read`, `notifications:read`, `notifications:write`, atau `academic:read` sesuai endpoint. Envelope REST, error, pagination, status code, dan endpoint terperinci ada di [openapi.yaml](openapi.yaml). OAuth protocol routes mempertahankan format protokol Better Auth. Di server mode, Android memakai endpoint baca untuk beranda, tugas, profil, jadwal, kalender mingguan, kelas, metadata katalog MyAcademic, dan notifikasi; web membaca profil, daftar/detail tugas, kalender, kelas, preferensi notifikasi, dan inbox melalui API. Tujuan modul akademik tetap placeholder tanpa integrasi resmi. Belum ada database yang dimigrasikan di lingkungan ini.

## Status migrasi (riwayat prototipe)

| Modul | Status data | API | Selesai |
|---|---|---|---|
| Auth | Demo fixture; server auth tersedia untuk akun yang diprovisikan melalui CLI | Better Auth cookie + OAuth/PKCE; pendaftaran publik mati | Provisioning lokal tersedia; proofing identitas masih perlu keputusan |
| Tugas | Demo memakai fixture; web dan Android server mode membaca tugas milik akun | `GET /api/v1/tasks` dan `GET /api/v1/tasks/{taskId}` dengan owner filter dan scope `tasks:read` | Web list/detail (#56) dan Android list/detail (#27, PR #31); komentar, lampiran, unggahan, dan perubahan status belum didukung |
| Profil | Demo tetap memakai fixtures; server mode memakai profil akun terautentikasi | `GET /api/v1/me` mengembalikan nama, email, username, dan role | Identitas profil tersedia; program studi, foto profil, dan pengeditan belum didukung |
| Jadwal harian dan semester | Demo memakai fixtures; server mode web dan Android memakai jadwal milik akun | `GET /api/v1/schedule/terms`, `/courses`, `/events` (`schedule:read`) | API web selesai (#25); Android selesai (#26, PR #32) |
| Kalender | Demo memakai fixtures; server mode membaca acara jadwal dan tenggat tugas milik akun | `GET /api/v1/schedule/events` dan `GET /api/v1/tasks?dueFrom&dueTo` | Kalender web dimigrasikan (#8); Android mingguan selesai (#37, PR #38), aksesibilitas diperbaiki (#39, PR #40) |
| Kelas dan arsip | Demo memakai fixtures; server mode web dan Android membaca kelas milik akun | `GET /api/v1/classes` dan `GET /api/v1/classes/{classId}`; roster peserta dan presensi belum tersedia | Web selesai (#12); Android selesai (#47, PR #51) |
| Absensi mahasiswa dan asisten | Simulasi hanya dalam demo; server mode menjelaskan API belum tersedia | Belum ada | Belum; menunggu kebijakan dan model data (#14, #28) |
| Notifikasi | Demo memakai fixtures; server mode web dan Android membaca serta mengubah status notifikasi milik akun | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notificationId}`, `POST /api/v1/notifications/read-all` (`notifications:read`, `notifications:write`) | Web selesai (#52); Android selesai (#57, PR #59); belum ada producer |
| Preferensi notifikasi | Demo memakai state simulasi; server mode menyimpan preferensi akun dan per kelas. Preferensi tampilan tetap lokal. | `GET/PATCH /api/v1/me/notification-preferences`; PATCH memakai `notifications:write` dan memvalidasi kepemilikan kelas | Web selesai (#18, PR #97, #98); pengiriman/push notifikasi belum tersedia |
| Berita | Artikel fiktif hanya dalam demo; server mode menampilkan gap sumber/API | Belum ada API list/detail berita yang disetujui | Kontrak dan sumber/editor dilacak #29; migrasi web #7 masih terbuka |
| MyAcademic hub | Demo uses fixture metadata; server mode loads the authenticated module catalog. | `GET /api/v1/academic/modules` and `GET /api/v1/academic/modules/{slug}` (`academic:read`) | Android requests `academic:read`; module destinations remain placeholders without official campus integrations. |
| RPS | Contoh hanya dalam demo; server mode menampilkan API belum tersedia | Belum ada | Migrasi API #3 masih terbuka |
| Kontrak kuliah | Metadata dan placeholder contoh hanya dalam demo; server mode menampilkan API belum tersedia | Belum ada | Migrasi API #65 masih terbuka |
| Jelajah | Katalog fiktif hanya dalam demo; server mode menampilkan sumber/API belum tersedia | Belum ada | API/sumber disetujui dilacak #67 |
| Obrolan | Thread dan kontak fiktif hanya dalam demo; server mode tidak memuat chat | Belum ada | API pesan #70 masih terbuka |
| Media | Berkas fiktif hanya dalam demo; server mode tidak memuat metadata atau file | Belum ada | API media #73 masih terbuka |
| Alat belajar | Pratinjau statis lokal tanpa AI atau pengiriman konten | Belum ada | Kebijakan AI dan integrasi belum ditetapkan |
| Sosial | Tautan contoh hanya pada pratinjau demo; server mode tidak memuat tautan | Belum ada | Tautan resmi menunggu verifikasi akun |

Perbarui tabel ini dan OpenAPI pada PR yang memigrasikan modul terkait.

## Status mobile Android (riwayat prototipe)

| Slice | Status | Catatan |
|---|---|---|
| Foundation, OAuth/PKCE, secure token refresh, profile/task reads, home shell | Complete (#24, PR #30 merged) |  |
| Schedule screens | Complete (#26, PR #32 merged) | Android day and semester views use merged owner-scoped schedule APIs. |
| Calendar | Complete (#37, PR #38 merged) | Uses the existing owner-scoped schedule events API; weekly date selection, agenda list, 48dp day controls, and full date semantics (#39, PR #40 merged). |
| Task list and detail | Complete (#27, PR #31 merged) | Paginated read API; no write, comment, attachment, or submission API exists. |
| Classes | Complete in this change (#47, PR #51) | Android reads owner-scoped class list, detail, and archive data. Fictional attendance history is read-only in demo mode; no attendance API or check-in exists. |
| Attendance/presensi | Blocked on owner policy and data model (#28) | No attendance history or action endpoint; official attendance actions remain out of scope. |
| Notifications | Complete (#57, PR #59) | Android uses owner-scoped list/read-state APIs with all/unread filters and pagination; demo mode uses fictional local examples. No producer or push channel is configured. |
| RPS catalogue | Complete for demo (#60, PR #62) | Android demo catalogue supports semester selection, search, pagination, and sample-only file notices. Server mode reports the missing RPS API; tracked by API issue #3. |
| Contracts catalogue | Complete for demo (#63, PR #64) | Android demo shows course metadata and marks contract details unavailable. Server mode reports the missing API; tracked by API issue #65. |
| Jelajah | Complete for demo (#66, PR #68) | Android demo groups fictional Kelas Merdeka/SPADA courses with search and example-only detail. Server mode reports the missing approved source/API; tracked by API issue #67. |
| Obrolan | Complete for demo (#69, PR #71) | Android inbox, search, fictional contact compose, and session-only threads. Server mode reports unavailable messaging API; tracked by API issue #70. |
| Media | Complete for demo (#72, PR #74) | Demo-only fictional file list with search, type filter, and non-downloadable preview. Server mode reports missing owner-scoped media API; tracked by API issue #73. |
| MyAcademic | Complete for authenticated catalogue reads (#75, PR #76) | Android requests `academic:read`; the existing mobile OAuth provisioning already allows this scope. Module destinations remain explicit placeholders pending official integrations. |
| Alat belajar | Complete (#77, PR #78) | Android implements static learning previews only; no AI, upload, persistence, or learning-tools API is used. |
| Sosial | Complete (#79, PR #80) | Android shows an intentional empty state until official CampusOS accounts are verified; no unverified links or API are used. |
| Install | Complete (#81, PR #82) | Android explains the installed app, Chrome home-screen steps, offline behavior, and update distribution limits without simulating install/update actions. |
| Asisten lab | Complete for demo (#84, PR #85) | Android gates assistant schedule and read-only attendance screens by profile role; demo uses fictional fixtures, while server mode reports API gaps #28 and #83. |
| Dokumentasi | Complete (#86, PR #87) | Android includes searchable offline guides that explain feature behavior, access, and current API/prototype boundaries. |
| Changelog | Complete (#88, PR #89) | Android shows searchable, category-filtered local prototype notes and clearly states that it is not synchronized with GitHub Releases. |
| Kelola akun | Complete (#90, PR #91) | Android documents unconnected integrations, local appearance preferences, secure session storage, preference reset, and logout. |
| Bantuan | Complete (#92, PR #93) | Android offers searchable offline FAQs, a documentation link, and validated local-only sample feedback. |
| Web inbox notifications | Complete (API #29; migration #4) | Server mode reads and updates owner-scoped data; demo mode uses fictional fixtures. `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notificationId}`, and `POST /api/v1/notifications/read-all`; no producer is configured. |
| News | Complete demo list/detail (#53, PR #55) | Fictional education examples appear only in demo mode. Server mode reports the unavailable source/API; API contract #29 and migration #7 remain open. |
| Profile/settings | Complete (#33, PR #34 merged) | Profile uses merged `GET /api/v1/me`; appearance preference is local to the Android app. |
| Accessibility and light/dark themes | Complete (#41, PR #42 merged) | Theme semantic colors meet WCAG AA contrast checks; task status badges are covered in both themes. |
| Remaining web navigation modules | Complete (#90, PR #91; #92, PR #93) | Every destination in `src/lib/nav.ts` has an Android route equivalent; API-backed modules keep their prototype and API boundaries documented above. |

## Spesifikasi kesiapan Android produksi

Status **Complete** pada tabel mobile di atas berarti slice UI/API yang disebut tersedia sesuai batasnya; status tersebut bukan pernyataan siap produksi. Seluruh mode demo memakai data fiktif. Data demo tidak boleh ditampilkan sebagai rekam akademik atau dipakai dalam build produksi.

### Sumber data dan status saat ini

| Area Android | Perilaku server yang tersedia | Batas produksi / pekerjaan tersisa |
|---|---|---|
| Auth dan profil | OAuth native authorization code + PKCE, token Bearer, refresh, logout/revoke; `GET /api/v1/me` | Provisioning dan proofing identitas akun, pemulihan akun, dukungan pengguna serta kebijakan sesi belum ditetapkan. |
| Home, tugas, jadwal, kalender | Baca profil/tugas, terms/courses/events jadwal dan kalender owner-scoped sesuai kontrak OpenAPI | Sumber produksi, jaminan kelengkapan data, refresh/staleness, dan operasi pemilik belum dibuktikan; pengubahan tugas, lampiran, komentar, dan submit belum tersedia. |
| Kelas | Baca daftar, detail dan arsip yang dibatasi kepemilikan | Roster dan data partisipan menunggu kebijakan/endpoint; presensi resmi tidak tersedia. |
| Notifikasi | Baca inbox, ubah status baca, tandai semua terbaca | Belum ada producer yang mengisi notifikasi dan belum ada kanal push. |
| Modul akademik/MyAcademic | API menyediakan katalog dengan `academic:read`; Android meminta scope tersebut dan provisioning mengizinkannya. | Halaman tujuan masih placeholder tanpa integrasi kampus yang disetujui. |
| RPS, kontrak, Jelajah | Informasi contoh pada demo | API/sumber resmi belum tersedia (#3, #65, #67). Jangan mengunduh atau membuka file contoh sebagai dokumen resmi. |
| Obrolan dan media | Contoh lokal untuk demo | API pesan/konversasi dan media owner-scoped belum tersedia (#70, #73); chat tidak terkirim dan media tidak dapat diunduh. |
| Berita dan sosial | Contoh fiktif; sosial sengaja kosong | Producer/editor berita belum disetujui (#29); akun sosial resmi belum diverifikasi. |
| Asisten lab | Role-gated UI, fixture jadwal dan absensi hanya dalam demo | Penugasan dan data presensi server belum tersedia (#83, #28); role screen tidak memberikan otorisasi server. |
| Bantuan, dokumentasi, changelog, install, akun, pengaturan | Konten panduan lokal; pilihan tema lokal; logout memakai auth controller | Feedback bantuan lokal tidak dikirim; changelog tidak sinkron dengan GitHub Releases; distribusi/update aplikasi mengikuti proses rilis manual. |

### Persyaratan lintas fitur

- **Environment:** `API_BASE_URL`, `CAMPUSOS_OAUTH_CLIENT_ID`, dan `CAMPUSOS_DEMO_MODE` berasal dari `--dart-define`. Dev emulator memakai `10.0.2.2:3000`. Release harus memakai HTTPS, client ID publik yang diprovisikan, dan demo `false`; konfigurasi gagal/invalid harus menghentikan startup release dengan pesan yang aman.
- **Sesi:** simpan token hanya di Android secure storage; jangan mencatat token atau data pribadi pada log. Refresh harus sekali saat 401 yang dapat diperbarui; kegagalan berujung sesi kedaluwarsa yang terarah. Logout menghapus token lokal sekalipun revoke jaringan gagal.
- **Kepemilikan/role:** API harus menegakkan owner, scope dan role. Klien hanya menyembunyikan/menampilkan affordance dan tidak menjadi boundary keamanan.
- **Kegagalan jaringan:** setiap fitur data menampilkan loading, empty, error dengan retry, offline, dan bila ada cache menandai data lama beserta waktu terakhir berhasil. Kegagalan tidak boleh diganti fixture secara otomatis.
- **Cache dan sinkronisasi:** kebijakan cache, retensi offline, invalidasi saat logout, konflik edit dan penghapusan data perlu ditentukan sebelum data akademik disimpan persisten pada perangkat.
- **Privasi:** minimalkan data lokal, minta izin Android hanya saat diperlukan, sediakan kebijakan privasi/dukungan, dan tetapkan masa retensi/penghapusan akun.
- **Rilis:** application ID `com.campusos.app` perlu disahkan sebelum rilis; signing key dan kredensial dikelola di luar repo; release pipeline, versioning, backup/recovery, staged rollout dan rollback perlu ditetapkan.

### API gap yang perlu diselesaikan

Issue terbuka yang memblokir fitur produksi meliputi #83 (penugasan asisten), #73 (media), #70 (pesan), #67 (sumber Jelajah), #65 (kontrak kuliah), #29 (kontrak berita/sumber), #7 (migrasi berita), #28 (kelas/presensi) dan #3 (dokumen RPS). Endpoint baru atau perubahan kontrak dibuat dalam PR web/API terpisah dan `openapi.yaml` diperbarui sebelum klien mengandalkannya. Tidak ada gap presensi yang diatasi lewat perubahan sisi Android saja.

Android `AuthService.oauthScopes` kini meminta `academic:read`; skrip provisioning mobile yang sudah ada juga mengizinkan scope itu. Pengguna Android perlu memperbarui aplikasi dan melakukan login ulang bila token aktifnya belum memiliki scope katalog.

### Gerbang penerimaan produksi

1. Semua data nyata berasal dari API/sumber yang pemiliknya menyetujui; tidak ada fallback diam-diam ke fixture.
2. Unit, widget, contoh payload OpenAPI, integration pada emulator, format, analyze, dan debug APK lulus; release build serta konfigurasi production diverifikasi di PR rilis.
3. Pengujian manual mencakup layar kecil/besar, light/dark, pembaca layar, konektivitas terputus, 401/403/429/5xx, refresh bersamaan, sesi kedaluwarsa, dan pemulihan setelah aplikasi dibuka ulang.
4. Aksi yang mengubah data memiliki konfirmasi, idempotency bila relevan, hasil server yang tegas, audit trail server, serta desain retry yang tidak menggandakan aksi.
5. UAT oleh pemilik produk/data dan persetujuan rilis direkam sebelum distribusi publik.


## MFA for staff and admin accounts (proposal)

_Merged from the former SPEC.md. Not implemented._

Status: **proposal only, not implemented.** Multi-factor authentication is a backlog item from the threat model (compromised admin account) and needs the owner's approval and a migration before any code ships.

### Goal

A stolen password alone must not give access to an admin or lecturer account. Students may enroll voluntarily but are not forced.

### Why now

- Admin accounts can read every student record, change roles and see the audit log. One phished password is a full compromise.
- The threat model lists MFA as the mitigation for credential stuffing and admin account takeover; it is also a common penetration-test finding.
- `ac.id` email ownership is not a strong second factor.

### Options

| Option | Pros | Cons | Source of truth |
|---|---|---|---|
| TOTP authenticator app | Works offline, familiar, cheap | Shared secret can be phished, users lose devices | Better Auth `twoFactor` plugin |
| Passkeys / WebAuthn | Phishing-resistant, no shared secret | Browser/device support, recovery still needed | Better Auth `passkey` plugin |
| Email one-time code | No extra app | Depends on email, weaker against a compromised mailbox | Custom, not preferred as the only factor |

Recommended first step: **TOTP plus single-use recovery codes**, then add passkeys when Better Auth's plugin is reviewed. Email OTP only as a last-resort recovery path through support.

### Proposed behavior

1. Every account with role `admin` or `lecturer` must enroll at the next sign-in after the flag is on; a short grace period keeps them signed in.
2. Students may opt in from **Akun**.
3. Recovery codes are generated once, shown once and stored hashed. An admin can reset another account's MFA only through a documented, audited support flow that verifies identity.
4. Disabling MFA for an admin requires a second admin and is audited.
5. Sign-in challenge is rate limited per account and IP, like the password step.
6. Audit events: `mfa.enrolled`, `mfa.disabled`, `mfa.recovery_used`, `mfa.reset_requested`.

### Implementation sketch

- Enable the Better Auth `twoFactor` plugin and run its schema migration (additive).
- New flag `mfa` (off by default in production) so enrollment can be staged.
- Web: enrollment screen under **Akun**, challenge step on `/login`, recovery-code download.
- API: the session must carry the MFA-verified state before staff endpoints accept the request; enforce in the session helper, not only the UI.
- Mobile: the OAuth flow needs a challenge step; coordinate with the Mobile Agent and update `openapi.yaml`/`ARCHITECTURE.md`.
- Tests: challenge required, wrong code rejected and rate limited, recovery code single use, disabled MFA rejected for staff, admin reset audited.

### Open decisions (owner)

1. TOTP only, or TOTP plus passkeys?
2. Required for lecturers, or only admins?
3. Grace period length and the support process for lost devices.

### Acceptance criteria

- A staff account without a completed second factor cannot read staff or admin endpoints.
- Recovery works for a lost device without weakening another account.
- Flag off means no behavior change.
- Threat model, ARCHITECTURE.md, WORKFLOW.md and release notes updated.


## Release notes for the v2 line (draft)

_Merged from the former SPEC.md. It was never published as v2.0.0; see CHECKPOINT.md for the release naming used at shelving._

Status: **draft, not released.** Tag `v2.0.0` and publish the GitHub Release only after the staging soak and limited beta in the launch checklist below, and with the owner's approval (see [WORKFLOW.md](WORKFLOW.md)).

### Highlights

CampusOS is no longer a prototype. Every screen works on real data through the `/api/v1` API shared by the web and Android apps, and demo mode, fixtures and the demo panel are gone.

- **Accounts:** sign-up with a verified ac.id email, onboarding profile (NPM, study program, cohort), password reset, email change, active sessions, data export, account deletion with a 30-day grace period, admin-approved roles.
- **Academic:** semesters and classes, KRS with SKS and capacity rules, Jelajah catalog and join codes, schedules and calendar from weekly meetings, QR attendance with a camera link, KHS with IPS/IPK, student card, finance information, RPS, course contracts, academic calendar, consultation and final-project guidance.
- **Teaching:** staff area for lecturers, lab assistants and admins: rosters, announcements, attendance sessions, assignments with grading, RPS and contract editors, guidance inbox.
- **Administration:** users and roles, approvals, audit log, CSV import with dry run, news CMS, moderation reports.
- **Social and content:** direct and class-group chat with live updates, blocks and reports; file uploads with signed downloads and submission attachments; news.
- **Quality and security:** enforced CSP, rate limits, bot protection, audit logging, dependency audit gate, accessibility (axe) and abuse-case e2e tests, bundle budget, threat model, runbooks, incident response, backup procedure, UU PDP retention policy.

### Breaking changes

- `CAMPUSOS_DEMO_MODE=true` is rejected at startup. Remove `CAMPUSOS_DEMO_MODE` and `NEXT_PUBLIC_CAMPUSOS_DEMO_MODE` from every environment. Local development needs a PostgreSQL database.
- `/api/v1/classes` and `/api/v1/schedule/*` now read the shared academic model. Response shapes are unchanged, but ids are class-offering and semester ids; legacy per-user course data is no longer returned.
- The classroom attendance QR now encodes `https://<host>/app/absensi#t=<token>`. App scanners must read the `t` fragment value.
- The simulated study-tools page (`/app/alat-belajar`) was removed.

### Upgrade steps (owner)

1. Apply all pending migrations with `npm run db:migrate` on Preview, then Production (see WORKFLOW.md section 3).
2. Set the environment variables in WORKFLOW.md (Resend, Turnstile, Supabase, Sentry, `CAMPUSOS_FLAGS`), and delete the demo flags.
3. Re-provision the mobile OAuth client (`npm run auth:provision-mobile`).
4. Grant the first admin with `npm run user:set-role -- --role admin` and load data with the CSV import.
5. Schedule the retention jobs (WORKFLOW.md).

### Known limitations

No automatic integration with campus systems; no MFA; no malware scanning of uploads; chat live updates are best effort (polling every 5 seconds is the source of truth); email and push delivery of notifications are not implemented; the Android app is updated separately.
