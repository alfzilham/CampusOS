# PRD — CampusOS

Status (2026-12-26): produk web/API v2 sudah dibangun dan sebagian besar fiturnya ada di kode; proyek **disimpan** sebelum rilis publik. Fakta diambil dari kode (`src/app/`, `src/server/`, `prisma/schema.prisma`, `docs/openapi.yaml`). Yang belum terbukti di perangkat atau di Production ditandai **belum diverifikasi**. Pekerjaan tersisa: [CHECKPOINT.md](CHECKPOINT.md).

## Masalah dan pengguna

Mahasiswa membutuhkan satu tempat untuk jadwal, kelas, tenggat, KRS, nilai, presensi, dan komunikasi kelas; dosen dan asisten membutuhkan alat kelas yang sederhana. CampusOS menyimpan data akademiknya sendiri (dimasukkan staf atau diimpor CSV), tidak terhubung ke sistem kampus.

Peran: **mahasiswa**, **asisten lab** (kelas yang ditugaskan), **dosen** (kelas sendiri, bimbingan), **admin** (pengguna, peran, data, moderasi, audit). Peran lebih tinggi tidak dipilih sendiri; `admin` hanya lewat CLI operator.

## Tujuan

- Satu kontrak REST `/api/v1` untuk web dan aplikasi Flutter.
- Batas kepemilikan data dan izin peran ditegakkan di server.
- Data pribadi minimal, retensi jelas, sesuai UU PDP (lihat bagian Privacy di bawah).

## Bukan tujuan

- Meniru atau mengumpulkan kredensial vendor, melewati captcha, atau mengakses sistem kampus tanpa API/izin resmi.
- Memproses pembayaran (keuangan hanya catatan baca-saja).
- Mengirim materi atau data mahasiswa ke penyedia AI.

## Cakupan (status kode)

| Area | Status | Catatan |
|---|---|---|
| Akun: daftar ac.id, verifikasi email, reset, ganti email, sesi aktif, ekspor data, hapus akun (30 hari) | Dibangun | Daftar/email butuh flag `signup`, Resend, Turnstile; belum aktif di Production |
| Akademik: semester, kelas, KRS (24 SKS, kapasitas), Jelajah, jadwal, kalender, presensi QR, KHS/IPS/IPK, kartu mahasiswa, keuangan, RPS, kontrak, konsultasi, tugas akhir | Dibangun | Data diisi admin/dosen; belum ada data nyata di Production |
| Staf: kelas, roster, pengumuman, tugas dan penilaian, asisten, pengguna, persetujuan peran, impor CSV, berita, laporan, audit | Dibangun | |
| Sosial: Pesan (chat langsung dan grup kelas), Media (unggah), Berita | Dibangun | Chat/Media butuh flag `chat`/`media` dan Supabase; belum aktif di Production |
| Android: auth, baca data, aksi tulis `academic:write` | Dibangun sebagian | Check-in QR dan join kelas belum diverifikasi di perangkat |
| MFA staf/admin | Usulan saja | Lihat SPEC.md |
| Push notification (FCM) | Belum | Issue #277 |

## Sukses dan keputusan terbuka

- Metrik keberhasilan, target kuantitatif, dan jadwal rilis: belum ditetapkan pemilik.
- Terbuka: peninjauan hukum Privacy/Terms, skala nilai, keputusan MFA, kontak privasi dan penunjukan pelindung data, perjanjian pemrosesan data dengan pemroses.


## Produk Android: sasaran finalisasi produksi

> Catatan status: bagian ini ditulis saat Android masih prototipe. Sebagian besar modul yang disebut "demo" kini membaca API (chat, media, berita, Jelajah, RPS, kontrak) dan aksi tulis sudah ada. Tahap P0-P4 tetap berguna sebagai urutan menuju rilis; periksa CHECKPOINT.md untuk yang belum selesai.

Aplikasi Flutter Android menyediakan workspace akademik native berbahasa Indonesia untuk mahasiswa dan, setelah aksesnya dipastikan, asisten lab. Implementasi saat ini adalah prototipe dengan fondasi autentikasi/API untuk sebagian resource serta mode demo lokal. Sasaran tahap berikutnya adalah mengganti perilaku demo dengan alur produksi yang menggunakan sumber resmi dan otorisasi server, kemudian menonaktifkan fixture pada artifact produksi. Pekerjaan ini belum boleh dianggap selesai hanya karena seluruh rute sudah tersedia.

### Prinsip produk

- Akun dan data setiap pengguna harus diverifikasi dan dibatasi di server; role dari UI saja tidak memberi izin.
- Pengguna harus dapat membedakan data tersinkron, cache, data belum tersedia, dan simulasi. Artifact produksi tidak boleh menyajikan fixture seolah-olah data pribadi yang nyata.
- Aksi akademik (presensi, pengumpulan tugas, perubahan nilai/KRS) hanya muncul setelah kontrak resmi, kelayakan, audit, dan kebijakan pemilik disetujui.
- Aplikasi harus tetap memberi state yang jujur saat offline, API gagal, sesi habis, atau sumber belum menyediakan data.
- Bahasa, aksesibilitas, dan tampilan light/dark tetap konsisten dengan desain CampusOS.

### Urutan kerja Android menuju produksi

| Tahap | Hasil yang diharapkan | Prasyarat / keputusan |
|---|---|---|
| P0 — Kesiapan operasi dan keamanan | Konfigurasi dev/prod yang tervalidasi; signing, versi, privasi, kebijakan sesi, logging aman, monitoring, dan prosedur rilis | Konfirmasi application ID `com.campusos.app`, domain/API produksi, pemilik operasi, kebijakan privasi dan retensi |
| P1 — Identitas dan fondasi data | Provisioning/onboarding akun yang disetujui, pemulihan akun, role yang authoritative, status sesi/refresh/logout yang dapat dipulihkan | Bukti identitas kampus, metode provisioning, provider email/SSO, dukungan dan proses pemblokiran akun |
| P2 — Data inti | Profil, tugas, jadwal, kalender, kelas, notifikasi memakai sumber produksi, pagination/refresh/cache dan observabilitas | API dan sumber data nyata; tiap gap dicatat dan ditutup melalui perubahan API terpisah |
| P3 — Penyelesaian modul | RPS, kontrak, komunikasi, media, berita, Jelajah, modul akademik dan asisten lab memakai API/sumber yang disetujui atau tetap disembunyikan | Issue API yang tersedia pada `docs/SPEC.md`; persetujuan pemilik data, akses dan retensi |
| P4 — Aksi resmi dan peluncuran | Presensi/pengumpulan atau aksi lain yang disetujui, UAT, hardening, signed release dan rollout | Model kebijakan, audit trail, idempotency, aturan kegagalan/duplikasi, support, persetujuan pemilik dan store listing |

Urutan detail tiap modul berada di tabel **Status mobile Android** pada `docs/SPEC.md`. Modul tanpa API/sumber/persetujuan tidak boleh diam-diam memakai fixture dalam server mode. Demo tetap tersedia hanya untuk pengembangan dan uji penerimaan, dipisahkan jelas dari distribusi produksi.

### Kriteria sukses rilis produksi

- Build release memakai HTTPS dan signing yang dikelola pemilik, tidak menyertakan rahasia, client secret, atau mode demo.
- Akses dan perubahan data diuji untuk akun berbeda serta role berbeda; semua otorisasi diberlakukan oleh server.
- Setiap layar memiliki loading, empty, error, offline dan stale-data behavior yang teruji; pesan tidak mengklaim keberhasilan sebelum server mengonfirmasi.
- Kontrak API, migrasi, retensi, dan sumber data sesuai kebijakan yang disetujui; tidak ada endpoint demo yang dianggap layanan resmi.
- Pemeriksaan format, analyze, unit/widget/contract test, integration test, build Android dan uji manual pada ukuran layar yang didukung lulus pada setiap PR fitur.
- Pemilik menetapkan target adopsi, crash-free sessions, waktu pemuatan, dukungan, jadwal rilis, dan pemilik data sebelum mengukur keberhasilan.


## Production plan and approved decisions (v2.0)

_Merged from the former PRD.md._

Status: approved by the owner on 2026-12-09. Goal: CampusOS v2.0 is a real, safe, production product. No demo or prototype behavior remains in production paths.

### Decisions (approved)

1. Sign-up: self-service with a campus email address, mandatory email verification, forgot/reset password. Allowed domains are configurable (CAMPUSOS_ALLOWED_EMAIL_DOMAINS), not hard-coded.
2. Academic data lives inside CampusOS (not integrated with the campus system). Lecturers/admins enter or import data (CSV). Students read.
3. Roles: student, assistant, lecturer, admin. Elevated roles are never self-selected; admin grants them (approval flow).
4. Social and content features are built for real: Pesan (chat), Media, Berita, Jelajah.
5. Finance (Keuangan) is read-only records. No payment processing.

### Resolved decisions (2026-12-09)

- Email domains: accept any address whose domain is, or is a subdomain of, ac.id (Indonesian higher-education domain; registration requires institution documents). No per-university list. Configurable via CAMPUSOS_ALLOWED_EMAIL_DOMAINS (default: ac.id with subdomain matching), plus CAMPUSOS_EMAIL_DOMAIN_DENYLIST. Everyone registers as student; lecturer, assistant and admin are granted only by admin approval. Admin can create accounts manually for people without a campus email.
- Email provider: Resend behind an EmailService interface. Non-production uses a console/log adapter. Owner must provide a sending domain and RESEND_API_KEY; until then production sign-up stays behind a feature flag.
- File storage: Supabase Storage behind a StorageService interface, private bucket, signed URLs only. Server-side env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (never exposed to the client). Owner creates the Supabase project and bucket.
- Realtime for Pesan: polling plus SSE, no extra service; keep the transport behind an interface so it can be swapped later.
- Defaults until the owner says otherwise: privacy and support contact is alfizilham@gmail.com; message retention 12 months; audit log 24 months; deleted accounts purged after 30 days; monitoring owner is the repo owner.

### Owner-provided setup (agents must list what is missing, never block on it)

- Sending domain and RESEND_API_KEY.
- Supabase project, storage bucket, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
- Turnstile (or equivalent) site and secret keys.
- Firebase config for FCM (mobile).
- All secrets are set by the owner in Vercel; agents never see them.

### Phases

#### Phase 0 - Foundations
- Email delivery service (interface + provider adapter, templates, bounce-safe).
- RBAC: roles, permission checks in services (not only UI), audit log table.
- Object storage adapter, realtime adapter, Sentry (or equivalent) with PII scrubbing.
- Staging environment (Neon branch + Vercel preview), migration policy, feature flags.
Exit: tests green, docs updated, staging works end to end.

#### Phase 1 - Accounts and authentication
- Pages: sign up, verify email, forgot password, reset password, onboarding profile (NPM, study program, cohort).
- Account: change password/email, active sessions list and revoke, data export, account deletion.
- Bot protection (Turnstile or equivalent), rate limits, email-domain allow-list, enumeration-safe responses.
- Role request and admin approval flow.
- Mobile OAuth keeps working; ARCHITECTURE.md updated.
Exit: a new student can sign up, verify, log in on web and mobile.

#### Phase 2 - Academic data model
- Prisma models + migrations + API v1 + openapi.yaml: classes, enrollment (KRS), grades (KHS), attendance sessions and records (QR), RPS, course contract, academic calendar, academic consultation, final project, student card, finance records (read-only).
- Ownership and role checks on every endpoint. Pagination bounds. Zod validation.
Exit: contract tests for every endpoint; no endpoint leaks another user's data.

#### Phase 3 - Role features
- Lecturer: class and roster management, QR attendance, task grading, RPS/contract editor, announcements.
- Assistant: lab attendance and schedule.
- Admin: users, roles/approvals, CSV import, moderation, news CMS, audit log viewer.
Exit: each role has an end-to-end flow covered by e2e tests.

#### Phase 4 - Social and content
- Pesan: DM and class groups, realtime, report/block, moderation, retention.
- Media: upload with size/type limits, signed URLs, malware-safe handling.
- Berita: CMS by admin, categories, publish workflow.
- Jelajah: class catalog, search, join by code.
Exit: abuse cases tested (spam, oversized files, unauthorized access).

#### Phase 5 - Mobile parity (Mobile Agent)
- Release hardening first (see mobile prompt), then screens for every module, sign-up handoff via system browser, new OAuth scopes, push notifications (FCM), offline-safe states.

#### Phase 6 - Quality and security
- Unit, integration, e2e (Playwright), accessibility audit, performance budget, load test.
- Threat model, CSP, dependency audit, backup and restore drill, runbooks, incident process.
- Privacy: retention policy, deletion, UU PDP alignment, updated privacy/terms.

#### Phase 7 - Launch
- Staging soak, limited beta, remove demo mode, fixtures, DemoPanel and FeatureGate from production code, tag v2.0.0, release notes.

### Working rules

- One issue and one PR per item; review, then squash-merge; release tag every 5 merged PRs. Follow AGENTS.md.
- Contract first: update docs/openapi.yaml before or with the API change. Mobile depends on it.
- Never print or commit secrets, .env, keystores, key.properties. Never run user:create, seed or migrations against the production database from an agent; the owner runs them.
- No destructive git (reset --hard, clean, force-push, branch -D, stash drop).
- Every feature ships with tests and doc updates. Windows local build uses: npm run build -- --webpack.
- Stop after each phase and report: merged PRs, tests, migrations the owner must run, env vars to set, risks.
- Do not use git worktrees. Work in the main project folder only. Only one agent works in the folder at a time. Start every session on a clean main (git switch main, git pull --ff-only); end every session with the working tree clean and checked out on main, all work pushed in PR branches.
- Never stop to ask about anything covered by "Resolved decisions". If something else is unclear, choose the safest reasonable default, record it in the PR description under "Assumptions", and continue.


## Privacy, retention and UU PDP alignment

_Merged from the former PRD.md._

Working document for the owner and for legal review. It is not legal advice; have counsel review the privacy notice and terms before the public launch. The in-app notices are `/privacy` and `/terms`.

### Roles

CampusOS is operated by an individual (the owner), who acts as data controller. Processors: Vercel (hosting), Neon (database), Supabase (file storage), Resend (email), Cloudflare Turnstile (bot check), Sentry (errors, if configured). Contact for privacy requests: alfizilham@gmail.com.

### Data inventory and retention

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

### Subject rights and how they are met

| Right (UU 27/2022) | How |
|---|---|
| Access and copy | Account page, section data: download a copy (`GET /api/v1/me/export`) |
| Correct | Profile and account pages; admins correct imported records on request |
| Delete / end processing | Account page: delete with a 30-day grace period; or email the privacy contact |
| Withdraw consent | Delete the account; notification preferences are adjustable in settings |
| Object, restrict, complain | Email the privacy contact; response within 3 x 24 hours, completion within 30 days |
| Breach notice | WORKFLOW.md (3 x 24 hours) |

### Children and sensitive data

CampusOS is for university students and staff; it does not knowingly collect data about children. Do not use it for health, religion or other specific data. Messages are not scanned or analysed.

### Cross-border processing

Vercel (region `sin1`), Neon, Supabase, Resend, Cloudflare and Sentry may process data outside Indonesia. The privacy notice says so; choose Singapore regions where available and review the processors' data-processing terms before launch.

### Open items for the owner

1. Confirm the privacy contact and whether a named person should be designated for data protection.
2. Legal review of `/privacy`, `/terms` and the breach notice template.
3. Sign data-processing terms with the processors above.
4. Schedule the retention jobs (WORKFLOW.md).
