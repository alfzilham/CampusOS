# WORKFLOW — CampusOS

> **Status (2026-12-26).** Bagian 1-10 (alur produk, ditulis saat prototipe) menyebut mode demo yang sudah dihapus di v2.0.0; baca sebagai riwayat alur dan UAT. Bagian **Operations** di bawah (deployment, runbook, rilis, backup/restore, insiden, soak, pentest) berlaku dan sudah digabung dari dokumen operasional lama. Perintah operasi yang menyentuh Production selalu dijalankan pemilik.

## 1. Design delivery lifecycle

Alur desain awal: audit → analisis → IA → token → wireframe → high-fidelity → interaksi → QA → handoff. Repo kini mencakup implementasi Next.js, fondasi auth/API fullstack, dan migrasi modul yang dikelola melalui issue/PR. Arahan berikut tetap mendeskripsikan batas dan bukti prototipe; status implementasi terkini dicatat di `PRD.md`, `SPEC.md`, dan `ARCHITECTURE.md`. Tidak ada izin deploy produksi atau memakai integrasi pihak ketiga tanpa keputusan dan kredensial resmi. Nama CampusOS dipakai oleh repo; status merek dagang/afiliasi belum ditetapkan.

```mermaid
flowchart TD
 A[Audit 27 screenshot dan 4 visual] --> B[Load 9 skill repositori dan catat status]
 B --> C[Mapping evidence ke screen dan state]
 C --> D[IA dan design tokens]
 D --> E[Wireframe mobile tablet desktop]
 E --> F[High fidelity dan shared components]
 F --> G[Prototype interaktif dengan fixture]
 G --> H[Responsive accessibility interaction QA]
 H --> I{Acceptance criteria terpenuhi?}
 I -->|Tidak| J[Perbaiki dan regression check]
 J --> H
 I -->|Ya| K[Handoff dengan evidence dan limitations]
```

Gate audit: semua screenshot tercatat, detail yang tidak terbaca disebutkan, skill log dibuat. Gate desain: satu design system, semua route terpetakan, tidak ada menu yatim. Gate prototype: semua CTA punya fungsi atau penjelasan keterbatasan. Gate QA: jangan claim PASS bila belum diuji; perbaiki blocker, laporan akhir mencakup ketidakpastian. Jangan menunda pekerjaan hanya karena skill eksternal tidak bisa dimuat; lakukan fallback sesuai PROMPT.md.

## 2. Navigasi dan autentikasi demo

```mermaid
flowchart TD
 A[Landing] --> B[Dokumentasi]
 A --> C[Changelog]
 B --> C
 A --> D[Login demo]
 D --> E{Validasi fixture}
 E -->|Gagal| D
 E -->|Berhasil| H[Beranda]
 H --> S[Jadwal dan Kalender]
 H --> K[Kelas dan Arsip]
 H --> T[Tugas]
 H --> L[Lainnya]
 L --> R[Absensi RPS Kontrak]
 L --> M[MyAcademic dan fitur sekunder]
 L --> P[Profil Akun Pengaturan]
 L --> B
 L --> C
 L --> X{Role demo asisten?}
 X -->|Ya| Y[Absensi dan Jadwal Asisten Lab]
 X -->|Tidak| Z[Akses tidak tersedia]
 P --> O[Keluar]
 O --> D
```

Route guard demo: URL app tanpa session → login → return ke intended route yang valid. Route tidak dikenal → 404. Role fixture menentukan visibility dan guard asisten, bukan sekadar menyembunyikan menu. Logout confirm lalu clear demo session, restore public route. Login, role, koneksi sumber bukan autentikasi sungguhan. PWA standalone dan web biasa menggunakan IA yang sama.

## 3. Jadwal, kalender dan dokumen akademik

```mermaid
flowchart TD
 A[Beranda] --> B[Jadwal hari ini]
 B --> C[Jadwal semester]
 B --> D[Kalender]
 C --> E[Pilih semester]
 E --> F[Tampilkan data fixture]
 F --> G{Hasil tersedia?}
 G -->|Ya| H[Daftar dan filter pencarian]
 G -->|Tidak| I[Empty atau error dengan retry]
 D --> J[Pilih minggu hari kelas jenis event]
 J --> K{Jenis event}
 K -->|Tugas| L[Detail tugas]
 K -->|Kuliah| M[Detail kelas atau jadwal]
 A --> N[RPS atau Kontrak Kuliah]
 N --> E
```

Semester default fixture aktif; perubahan filter draft belum mengubah data sampai apply pada RPS/kontrak/jadwal semester. Saat loading, pertahankan ruang layout dan hindari stale response menimpa pilihan terbaru; jika tidak ada data, tampilkan empty dengan opsi reset. Pencarian menyaring hasil periode terpilih. Kalender minggu prev/next/today, source/type labels. RPS unduh format hanya jika fixture asset ada; kontrak hanya metadata terlihat. Tidak ada perubahan data KRS nyata.

## 4. Absensi (mahasiswa dan asisten)

```mermaid
flowchart TD
 A[Buka Absensi] --> B{Role dan konteks valid?}
 B -->|Tidak| C[Akses tidak tersedia]
 B -->|Ya| D{Online dan data cukup?}
 D -->|Tidak| E[Offline atau stale: perbarui status]
 D -->|Ya| F{Waktu absensi pada fixture?}
 F -->|Belum atau berakhir| G[Status informatif dan refresh]
 F -->|Terbuka| H[CTA absensi demo]
 H --> I[Konfirmasi konteks kelas]
 I --> J[Submitting mock]
 J --> K{Hasil mock}
 K -->|Berhasil| L[Tercatat DEMO]
 K -->|Gagal atau expired| M[Error dan perbarui status]
```

Jangan mengambil QR, lokasi, kredensial, cookie, captcha, atau mengirim request absensi asli. Tidak ada auto-absen, bypass, background queue atau hasil palsu sebagai status resmi. Jika konteks asisten, guard dan route berbeda. Tombol hanya aktif ketika fixture eligible; cek lagi saat konfirmasi, disable double submit. REF27/REF19 mendukung keadaan belum waktu; semua state tambahan adalah simulasi desain.

## 5. Kelas dan tugas

```mermaid
flowchart TD
 A[Kelas] --> B[Filter akademik umum dan periode]
 B --> C[Detail kelas]
 C --> D[Tabs Sesi Asesmen Peserta Kelompok Info]
 C --> E[Detail presensi demo]
 D --> F[Search peserta demo]
 F --> G[Obrolan demo]
 A --> H[Arsip]
 C --> T[Daftar tugas terkait]
 U[Tugas dari bottom nav] --> T
 T --> V[Filter status kelas deadline]
 V --> W[Detail tugas]
 W --> X[Tambah atau buat lampiran demo]
 X --> Y{Valid dan deadline mengizinkan?}
 Y -->|Tidak| Z[Error inline atau blocked]
 Y -->|Ya| AA[Konfirmasi tandai selesai demo]
 AA --> AB[Mock result]
 AB --> AC[Refresh status dan kembali ke daftar]
 W --> AD[Komentar kelas atau pribadi demo]
```

Aksi utama `Tandai sebagai selesai` mengikuti screenshot, jangan menyamakan dengan pengiriman file resmi tanpa bukti. Jika fixture memakai upload, hasil tetap mock dan jelas berbeda dari completion. Attachment error/removed/queued; dialog confirm tidak menutup sebelum hasil tersedia atau cancel. Deadline yang tidak diketahui tidak boleh dianggap overdue. Status “Belum Diserahkan” dan “Selesai” tetap ada sebagai filter. Kelas join/add hanya demonstrasi; permission asli belum diputuskan. Tab detail tanpa data menggunakan placeholder, tidak mengarang asesmen dan nilai.

## 6. Pengaturan, komunikasi dan fitur sekunder

Pengaturan: toggle → pending save → success demo / error rollback → status live region; preference local hanya non-sensitive. Notifikasi: daftar → mark read demo → deep link → fallback jika target hilang. Obrolan: list → search atau compose → thread → send demo; ketika offline tandai draft belum terkirim. Berita/Jelajah: buka kartu demo → detail atau penjelasan, jangan tautkan ke URL rekaan. Alat belajar AI: pilih jenis → preview fixture/informasi batasan → kembali; tidak mengirim materi kuliah atau data pribadi ke AI tanpa kebijakan. MyAcademic: hub → placeholder module → kembali; jangan menjanjikan nilai/KRS/keuangan yang tidak terlihat. Sosial: tautan terverifikasi saja; empty jika belum ada. Bantuan menuju Docs dan feedback demo.

## 7. PWA state flow

```mermaid
flowchart TD
 A[App dibuka] --> B{Standalone?}
 B -->|Ya| C[App shell safe area]
 B -->|Tidak| D[Browser shell]
 D --> E{Install didukung?}
 E -->|Ya| F[CTA install opsional]
 E -->|Tidak| G[Panduan atau fallback]
 C --> H{Koneksi tersedia?}
 D --> H
 H -->|Ya| I[Load atau revalidate fixture]
 H -->|Tidak| J[Offline banner dan data demo aman]
 J --> K[Block aksi sensitif]
 K -->|Reconnect| I
 I --> L{Update tersedia?}
 L -->|Ya| M[Banner update dan konfirmasi reload]
 L -->|Tidak| N[Lanjutkan task]
 M --> N
```

Jika runtime tidak mendukung install/SW, gunakan toggle state simulasi dalam preview tester, bukan mengklaim PWA terinstal. Jangan memunculkan prompt browser tanpa alasan. Form draft tidak boleh hilang saat update tanpa konfirmasi. Detail cache dan responsive di RESPONSIVE.md.

## 8. Public docs dan GitHub changelog (arsitektur konseptual)

Docs: public route → search → article → anchor navigation → prev/next → kembali app. Dokumentasi aktual mengikuti fitur yang telah tersedia, menandai demo dan batasan. Changelog: public route → list rilis → filter/search → detail versi → source URL bila tersedia. Webhook di bawah adalah **usulan integrasi masa depan**; repo target, hosting, database, endpoint final, secret, access token, private/public status, event policy dan kebutuhan approval belum ditentukan. Jangan mengatur webhook sungguhan di Claude Design. Tampilkan rilis contoh, label demo, empty/error/stale dan retry yang benar secara visual.

```mermaid
flowchart TD
 A[GitHub Releases] -->|release webhook HTTPS| B[Server endpoint konseptual]
 B --> C{Signature valid dan repo diizinkan?}
 C -->|Tidak| D[Reject dan log aman]
 C -->|Ya| E{Event relevan dan delivery baru?}
 E -->|Tidak| F[Acknowledge atau ignore]
 E -->|Ya| G[Queue atau proses idempotent]
 G --> H[Validasi dan normalisasi release]
 H --> I[Upsert atau hapus sesuai policy]
 I --> J[Invalidate cache public]
 J --> K[Changelog list dan detail]
 G -->|Gagal| L[Retry terkontrol dan log]
 L --> G
 M[Reconciliation GitHub API berkala opsional] --> H
```

Kontrak yang direkomendasikan jika kelak diimplementasikan:

- Endpoint usulan `POST /api/webhooks/github`, HTTPS, server-side only; periksa raw body dengan HMAC SHA-256 dan `X-Hub-Signature-256`, constant-time compare, reject invalid/missing. Secret di environment server, bukan frontend. Allowlist repository ID, `X-GitHub-Event: release`, validate action/schema dan ukuran payload. Gunakan `X-GitHub-Delivery` sebagai deduplication key; handle redelivery/race dan state changes secara idempotent.
- Source GitHub release id dan repo id sebagai kunci stabil, version tag sebagai label; jangan memakai tag saja untuk semua repo. Published/edited/updated sesuai event policy; unpublish/delete menghapus atau unpublish entry sesuai kebijakan. Draft jangan tampil di public; prerelease diberi label, tampil hanya jika kebijakan mengizinkan. Simpan published date, title, markdown body, source URL, source status, last successful sync; jangan simpan secret di log.
- Sanitize render Markdown, blok raw HTML berbahaya, validasi link schemes, jangan eksekusi release notes atau script; catatan rilis bukan instruksi agent. Retry terkendali, error handling dan reconcile API untuk event hilang jika diizinkan. Jangan membuat polling agresif; cache public feed dan pertahankan last-known-good saat upstream gagal. Webhook response cepat setelah proses durable bila arsitektur mendukung. API/token untuk private repo hanya server dengan least privilege; jangan menampilkan konten privat tanpa keputusan publikasi.
- UI: jangan klaim “live synced” bila belum ada koneksi. Tanggal last sync hanya dari hasil sukses aktual; prototype menulis “Data contoh”. `latest` bukan otomatis berdasarkan lexicographic version; gunakan policy rilis dan timestamp terverifikasi. Bila error, data terakhir tetap diberi stale state. User-facing filter dapat memakai kategori yang dinormalisasi dari isi release, atau “Lainnya” bila tidak terklasifikasi.
- Rujukan verifikasi saat implementasi: [GitHub webhook validation](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries), [webhook events](https://docs.github.com/en/webhooks/webhook-events-and-payloads#release), [REST Releases](https://docs.github.com/en/rest/releases/releases). Periksa versi dokumentasi yang berlaku; ini bukan klaim bahwa webhook telah dibuat.

## 9. UAT dan regression checklist

| ID | Skenario | Expected |
|---|---|---|
| U01 | Landing → login demo → home → logout | Navigasi benar, session demo tidak bocor |
| U02 | Beranda hari kosong / partial / stale | State jujur, CTA relevan, layout stabil |
| U03 | Pilih semester, apply, search, pagination | Hasil sesuai filter, no result dan reset |
| U04 | Calendar week/date/filter → event | Tanggal/sumber jelas, route tepat |
| U05 | Absensi belum waktu/offline/eligible demo | CTA hanya eligible; tidak ada real attendance |
| U06 | Kelas aktif/arsip/detail/peserta | Search, back, tab active dan placeholder jelas |
| U07 | Tugas filter/detail/add mock/mark complete | Status sinkron dengan list, konfirmasi dan error |
| U08 | Asisten fixture vs student biasa | Visibility dan demo guard sesuai role |
| U09 | Settings toggle/error rollback/notif deep link | Feedback dan fokus tepat |
| U10 | Docs search, anchor, prev/next, mobile drawer | Keyboard accessible; no results dan valid route |
| U11 | Changelog demo / stale / error / detail | Tidak ada klaim sync nyata; link valid atau nonklik |
| U12 | PWA install/offline/update | Native atau simulasi jujur, no unsafe caching |
| U13 | Mobile/tablet/desktop resize/zoom | No global overflow, nav adaptif, no lost functionality |
| U14 | Keyboard, SR, contrast, reduced motion | WCAG 2.2 AA target; focus visible, no trap selain modal |
| U15 | Skill preflight + visual audit | 9 repo tercatat; tidak ada UI generik/fintech literal |

Gunakan tabel hasil dengan `PASS/FAIL/NOT TESTED`, viewport/browser, screenshot atau langkah reproduksi, severity P0 (blocking)/P1 (major)/P2 (minor), perbaikan dan retest. Uji ulang route terkait setelah mengubah shared components. Prioritas: akses dan data boundary, navigasi/tugas kritis, accessibility, responsive, baru visual polish. Jangan menyebut prototipe production-ready jika backend atau browser capability belum diuji.

## 10. Handoff dan open decisions

Deliverables Claude: navigable prototype, 3 viewport modes, shared design tokens/components, screen/state inventory, fixture, skill log, QA evidence dan limitations. Catat perubahan dari paket, termasuk token/route yang berbeda. Keputusan terbuka: provider authentication dan API resmi SIM Kuliah/EdLink/Classroom, data ownership/permission, detail tab/menu yang tidak tampak, aturan attendance dan submission, AI provider, sosial links, backend/deploy, cache privat dan push permission. Branding ditetapkan di `docs/DESIGN.md`; backend mengadopsi Next.js, Neon PostgreSQL dan Prisma sesuai rencana implementasi. Tidak ada klaim akses resmi. Seluruh data pribadi screenshot harus diganti sebelum dibagikan atau dipublikasikan.


# Operations

The sections below are the operational runbooks (merged from the former DEPLOYMENT, RUNBOOKS, RELEASING, BACKUP_RESTORE, INCIDENT_RESPONSE, STAGING_SOAK and PENTEST_CHECKLIST documents).


## Deployment runbook

This runbook prepares CampusOS for a controlled first production launch. It does not deploy or create a release. Keep Preview data synthetic and separate from production.

### 1. Create Neon and Vercel projects

1. Create a Neon project in AWS Singapore (`aws-ap-southeast-1`). Neon fixes the region at project creation; keep the application close to the database ([Neon regions](https://neon.com/docs/introduction/regions)).
2. Create separate `production` and `preview` database branches. Use the production branch only for real accounts. Preview must contain synthetic data; do not copy real student records into it.
3. Copy the pooled connection string for `DATABASE_URL` and the direct connection string for `DIRECT_URL`. The pooled hostname contains `-pooler` and is suitable for app requests; use the direct URL for Prisma migrations ([Neon connection pooling](https://neon.com/docs/connect/connection-pooling)). Each environment must use URLs for its own branch. Keep `sslmode=verify-full` in both URLs: it verifies the certificate and hostname, and `pg` warns on weaker SSL modes.
4. Import this repository into Vercel with the repository root as the project root and the Next.js preset. Use Node.js 24.x. Keep `npm ci` as install command and `npm run build` as build command. The build validates production env, generates Prisma Client and builds Next.js; it does not run migrations.
5. Set the Vercel Function region to `sin1` (Singapore, `ap-southeast-1`) to match Neon ([Vercel regions](https://vercel.com/docs/regions), [Function region configuration](https://vercel.com/docs/functions/configuring-functions/region)).

### 2. Configure environment variables

Set values separately under Vercel **Production** and **Preview**. Vercel applies variable changes to new deployments, so redeploy after changing them ([environment variables](https://vercel.com/docs/environment-variables), [deployment environments](https://vercel.com/docs/deployments/environments)).

| Variable | Production | Preview |
| --- | --- | --- |
| `DATABASE_URL` | Pooled URL for production Neon branch | Pooled URL for preview Neon branch |
| `DIRECT_URL` | Direct URL for production Neon branch | Direct URL for preview Neon branch |
| `BETTER_AUTH_SECRET` | Unique random secret, at least 32 characters | Different unique random secret, at least 32 characters |
| `BETTER_AUTH_URL` | Exact canonical HTTPS origin | Exact stable Preview origin used to sign in |
| `CAMPUSOS_MOBILE_CLIENT_ID` | `campusos-mobile` (or provisioned client ID) | Preview OAuth client ID if used |
| `CAMPUSOS_MOBILE_REDIRECT_URI` | `com.campusos.app:/oauth2redirect` | Same exact URI if mobile Preview is used |
| `RESEND_API_KEY` | Resend API key (owner-provided; leave unset until the sending domain is verified) | Optional; unset uses the console adapter |
| `CAMPUSOS_EMAIL_FROM` | Verified sender, e.g. `CampusOS <no-reply@your-domain>` | Optional |
| `SUPABASE_URL` | Supabase project URL (owner-provided) | Optional; unset uses in-memory storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key, server-side only, never `NEXT_PUBLIC_` | Optional |
| `CAMPUSOS_STORAGE_BUCKET` | Private bucket name (default `campusos-files`) | Optional |
| `SENTRY_DSN` | Sentry DSN (owner-provided, optional) | Optional, separate project or environment tag |
| `SENTRY_ENVIRONMENT` | `production` | `preview` |
| `CAMPUSOS_FLAGS` | Comma-separated enabled flags; leave empty until a feature is ready | Empty or `*` |
| `CAMPUSOS_ALLOWED_EMAIL_DOMAINS` | `ac.id` (subdomains match) | `ac.id` |
| `CAMPUSOS_EMAIL_DOMAIN_DENYLIST` | Optional comma list | Optional |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile secret (owner-provided) | Turnstile test secret |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key (public) | Turnstile test site key |
| `CAMPUSOS_SEED_USER_ID` | Leave unset | Leave unset except an explicit synthetic seed operation |

Without `RESEND_API_KEY` and `CAMPUSOS_EMAIL_FROM`, production uses a disabled email adapter (email-dependent features such as sign-up stay behind flags); non-production logs only the recipient domain and subject to the console.

Create the Supabase bucket as **private** (no public access); CampusOS only hands out signed URLs valid for at most 15 minutes. Without Supabase keys, production disables file features. Realtime for Pesan uses polling plus Server-Sent Events through `src/server/services/realtime/`; the in-process transport is per serverless instance, so clients always poll to catch up and the transport can be swapped for a shared broker later.

Error reporting (`src/server/monitoring/`) sends only a scrubbed message, a stack with project-relative paths, the route without query string, method and request id. It never sends request bodies, headers, cookies, query strings, user ids or emails, and does nothing when `SENTRY_DSN` is unset. Browser-side capture is not enabled; it would need a CSP `connect-src` change and its own review.

Run migration `20261209120000_verify_existing_users` together with the next deploy: it marks accounts provisioned before self-service sign-up as email-verified, because sign-in now requires verification. `signup` additionally needs `TURNSTILE_SECRET_KEY` in production.

Vercel manages `NODE_ENV` and `VERCEL_ENV`; do not override them. Never set `CAMPUSOS_ALLOW_SEED` in Vercel. Delete `CAMPUSOS_DEMO_MODE` and `NEXT_PUBLIC_CAMPUSOS_DEMO_MODE` if they are still set: demo mode was removed in v2.0.0 and `true` is rejected. `BETTER_AUTH_URL` must match the origin users visit because trusted origins are exact; avoid wildcard Preview origins. Keep Preview database and auth secrets distinct from Production.

### 3. Deploy schema changes and promote

1. Confirm the production Neon branch and direct migration URL. Before a migration, create a named Neon branch snapshot from production.
2. Merge the reviewed change and let Vercel create the production deployment. Keep the production domain from serving that deployment until migration and smoke checks pass; use staged/manual promotion where configured.
3. From the repository root, with the Production `DIRECT_URL` available in the shell, run `npm run db:migrate`. `prisma7.config.ts` selects `DIRECT_URL` first. Do not run migrations as a Vercel build step.
4. Check `npx prisma migrate status`, then promote/assign the deployment to the production domain and verify the canonical HTTPS origin.

For Preview, migrate its own branch before exercising the deployment. `npm run db:seed` is guarded: seed only a synthetic student in a non-production environment, with `CAMPUSOS_ALLOW_SEED=true` and `CAMPUSOS_SEED_USER_ID` set explicitly.

### 4. Provision accounts and OAuth

Self-service sign-up stays off in production until `CAMPUSOS_FLAGS` includes `signup` (see section 10). Operators can always provision accounts with the trusted local CLI against the intended database:

```powershell
npm run user:create -- --name "Student Name" --email student@example.edu --username student --role student
npm run user:set-password -- --user-id <id>
npm run user:set-role -- --user-id <id> --role assistant
```

`user:create` requires `--name`, `--email`, and `--role` (`student` or `assistant`); `--username` is optional. Run `npm run user:create -- --help` to print usage without loading environment files or connecting to the database.

The CLI prints a one-time temporary password; deliver it through a secure channel and require the person to change it in **Akun**. Password reset invalidates existing sessions. See [Authentication](ARCHITECTURE.md).

Provision the mobile OAuth client with the exact native redirect URI and verify it without changing the provider:

```powershell
npm run auth:provision-mobile -- --check
```

Successful check output includes only the client ID.

### 5. Smoke checks

After promotion, check:

1. `/api/health` returns `{"status":"ok"}` and `/api/v1/health` returns HTTP 200 with `{"status":"ok"}`.
2. Landing page, `/privacy`, `/terms`, and `/docs/pasang-aplikasi` load over HTTPS; `/downloads/android.json` reports no APK URL until an actual signed release is published.
3. The first provisioned user can sign in, change their password at `/app/akun`, sign out, and sign in again.
4. `/api/v1/me` and a small set of authenticated owner-scoped endpoints return only the signed-in user's data.
5. `npm run auth:provision-mobile -- --check` succeeds from a trusted local environment.

Do not represent demo fixtures as official campus records. Avoid using real student records in screenshots, Preview, or logs.

### 6. Rollback and credentials

For an application regression, use Vercel Instant Rollback to route traffic to the prior deployment. It does not restore database state or environment variables; after rollback, automatic production-domain assignment is disabled until rollback is undone or a deployment is promoted ([Instant Rollback](https://vercel.com/docs/instant-rollback), [promoting deployments](https://vercel.com/docs/deployments/promoting-a-deployment)).

For a failed schema migration, assess forward repair first. Neon restore replaces the selected branch state and can interrupt connections; retain the pre-migration branch and account for writes made since the snapshot ([Neon branches](https://neon.com/docs/manage/branches), [instant restore](https://neon.com/docs/postgres/backup-restore/branch-restore)). Coordinate application rollback with database compatibility.

To rotate the auth secret, update the matching Vercel environment and redeploy; users may need to sign in again. To rotate database credentials, update both pooled and direct URLs for the same branch, redeploy, verify health, then revoke the old credential. Never place secrets in the repository or logs.

### 7. Custom domain

Add the chosen domain under Vercel project **Settings → Domains**, configure the DNS records Vercel displays, and wait for its TLS certificate. Choose one canonical origin (apex or `www`), update Production `BETTER_AUTH_URL` to that exact HTTPS origin, redeploy, and verify sign-in callbacks and redirects. See [Vercel domain deployment](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting-domains).

### 8. Staging environment

Staging is the Vercel **Preview** environment backed by its own Neon branch (never a copy of production data).

1. Create a long-lived Neon branch `staging` from an empty or synthetic-data parent, and use its pooled and direct URLs for Preview `DATABASE_URL` and `DIRECT_URL`.
2. Give Preview its own `BETTER_AUTH_SECRET`, Resend sandbox key and sender (or leave email unset to use the console adapter), a separate Supabase bucket, and `CAMPUSOS_FLAGS=*`.
3. Use one stable Preview origin (for example a Vercel branch domain for a `staging` git branch) as `BETTER_AUTH_URL`, because trusted origins are exact.
4. Apply migrations to the staging branch first (`npm run db:migrate` with the staging `DIRECT_URL`), then run the smoke checks in section 5 and the Playwright suite against it.
5. Seed only synthetic users in staging (`CAMPUSOS_ALLOW_SEED=true`, never in Vercel).

### 9. Migration policy

- Migrations are committed with the PR that needs them and are listed in the PR description. Agents never apply them to production; the owner runs `prisma migrate deploy`.
- Before merging a PR that adds `prisma/migrations`, run `npm run db:check` with the target `DIRECT_URL` in the shell. It is read-only and exits non-zero when a committed migration is pending or a recorded migration failed. Because a merge to `main` deploys to Production, never merge the PR before the migration is applied to the target database (Production included). The check must never receive production credentials in CI; use a staging database in CI or run it manually.
- Production migrations are run only by the owner, after a Neon branch snapshot, with `npm run db:migrate`; paste the `npx prisma migrate status` output (secrets removed) in the PR or issue.
- Prefer additive, backward-compatible changes (new tables, nullable or defaulted columns) so the previous deployment keeps working during rollout. Destructive changes (drops, renames, type changes) use expand, migrate, contract across at least two releases.
- Order: snapshot the production Neon branch, migrate staging and verify, migrate production, then promote the deployment.
- Never edit a migration that has been applied anywhere; add a new one.
- Rollback is forward repair first; Neon branch restore is the last resort (see section 6).

### 10. Feature flags

`CAMPUSOS_FLAGS` controls real features that depend on owner setup or are still being built (`signup`, `roleRequests`, `chat`, `media`). In production nothing is on until listed. A flag whose infrastructure is missing stays off even when listed: `signup` and `roleRequests` need Resend, `media` needs Supabase. News and Jelajah are always available and have no flag. Check flags in services with `isFlagEnabled` from `src/server/feature-flags.ts`.

### 11. Scheduled account purge

Accounts marked for deletion are removed 30 days after the request. Until a scheduler is set up, the owner runs `npm run user:purge-deleted` (with the production `DIRECT_URL`, see section 3) at least weekly; `-- --dry-run` makes no changes. Run it with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set: stored files are removed before the rows, an account whose file cannot be removed is kept and audited as `account.purge_failed` so the run can be retried, and the command exits non-zero when that happens. Run migration `20261209160000_account_deletion` before deploying this feature.

### 12. Re-provision the mobile OAuth client after Phase 2

Phase 2 added the OAuth scope `academic:write` (enrolling, QR check-in, consultation and final project actions from the app). After deploying, run `npm run auth:provision-mobile` (without `--check`) against the production database so the mobile client is allowed to request it, then `npm run auth:provision-mobile -- --check`. Users sign in again to grant the new scope.

### 13. Loading academic data with CSV import

Admins load data at **Impor CSV** (`/staff/impor`). Recommended order, one file per type, each checked with **Periksa (simulasi)** before **Impor sekarang**:

1. `semesters` (code, dates, KRS window; `active=true` deactivates the others)
2. `offerings` (classes with lecturer email, room, capacity and weekly meetings; lecturers must already have accounts with the lecturer role)
3. `enrollments` (students are identified by NPM, so they must have completed onboarding)
4. `grades` (`published=true` makes them visible to students) and `finance`

Download each template from the same page. Files are UTF-8 with a header row, at most 2 MB and 2000 rows; a single bad row means nothing is saved and the screen lists every problem with its line number. Re-importing the same file is safe (classes, semesters, finance with a `reference`, and grades update in place). Imports are audit logged as `import.completed`. Letter grades are derived from scores on the 4.0 scale unless a `letter` is given.

### 14. Enabling media and chat

1. Create a **private** Supabase Storage bucket (default name `campusos-files`) and set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `CAMPUSOS_STORAGE_BUCKET` in Vercel (server-side only, never `NEXT_PUBLIC_`). Without them the `media` flag stays off even if listed.
2. Deploy migrations `20261212100000_media` and `20261212120000_chat` (in that order; additive) to Preview first, then Production (see section 3).
3. Add `media` and `chat` to `CAMPUSOS_FLAGS`. Switch each on in Preview and send a test message and upload before Production.
4. Smoke check: upload a PNG at **Media**, open a direct chat from two accounts that share a class, and confirm a stranger gets 404 for the conversation.

### 15. Scheduled chat retention

Messages older than 12 months (and their attachment files) are deleted by `npm run chat:purge-old` (`-- --dry-run` reports the count only). Run it weekly with the production `DIRECT_URL`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set so files are removed from storage too; without storage variables the files are only marked deleted. Account deletion cascades to a person's messages, blocks and file records. `npm run user:purge-deleted` (section 11) removes that person's stored files from Supabase Storage before deleting the rows; it keeps and audits an account when a file cannot be removed and exits non-zero so it can be retried. Without Supabase variables, accounts that still have files are not purged. For an immediate erasure, run the purge after waiving the grace period and confirm the `media/<userId>/` prefix is empty.

### 16. Production promotion workflow (proposal)

Today every merge to `main` deploys directly to Production. That is how a deployment reached Production before its migrations were applied (#204). Proposed workflow for the owner to approve and configure in Vercel; the repository side is this documented proposal and the migration release gate in [WORKFLOW.md](WORKFLOW.md).

1. **Require an explicit promotion.** In Vercel → Project → Settings → Git, either set the Production Branch to a dedicated `production` branch that is only fast-forwarded after smoke checks, or keep `main` and promote each deployment manually (Deployments → Promote to Production). Preview deployments per PR stay automatic. Merge to `main` then no longer changes what users see.
2. **Preview database on a Neon branch.** Point Preview `DATABASE_URL` and `DIRECT_URL` at the long-lived Neon `staging` branch (already migrated, synthetic data only), never at the production branch.
3. **Required Preview environment variables** (Settings → Environment Variables → Preview): `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET` (different from Production), and `BETTER_AUTH_URL` (the exact stable HTTPS Preview origin, because trusted origins are exact). Optional per feature: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CAMPUSOS_STORAGE_BUCKET` (separate bucket), `RESEND_API_KEY`, `CAMPUSOS_EMAIL_FROM`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT=preview`, `CAMPUSOS_FLAGS=*`, `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
4. **Before promoting:** Web checks and E2E are green; `npm run db:check` is clean against Production (read-only, owner-run); every pending migration is applied (section 9); the smoke checks in section 5 pass on the Preview deployment.
5. **Rollback:** Instant Rollback stays available (section 6).

Vercel settings and environment variables are owner-only actions; agents document them and never change them.


## Runbooks

Short procedures for operators. Never run migrations, seed or user-creation commands against Production from an automated agent; the owner runs them.

### Deploy and roll back

- Merge to `main` deploys to Vercel. Check Web CI and E2E first.
- Roll back from the Vercel dashboard by promoting the previous deployment. Database migrations are additive, so the previous code keeps working after a rollback.
- A failed migration: do not edit applied migrations. Restore from a Neon branch if data is damaged (WORKFLOW.md), otherwise fix forward with a new migration.

### Switch a feature off quickly

Remove the flag from `CAMPUSOS_FLAGS` (`signup`, `roleRequests`, `chat`, `media`) in Vercel and redeploy. In production nothing is on unless listed. News and Jelajah have no flag.

### Rotate a secret

1. Generate the new value in the provider (Supabase, Resend, Turnstile, Neon role) or with a password manager (`BETTER_AUTH_SECRET`, at least 32 random characters).
2. Update it in Vercel for Production and Preview, redeploy.
3. Revoke the old value at the provider. Rotating `BETTER_AUTH_SECRET` signs everyone out.
4. Record the rotation in the incident note. Never paste the value anywhere else.

### Email is not arriving

Check the Resend dashboard (domain verified, API key valid, suppression list). While down, sign-up and role requests fail closed; password reset also depends on email. Users can retry later; operators can set a temporary password with `npm run user:set-password` through a private channel.

### File storage is failing

Uploads return 503 and downloads fail. Check the Supabase project status and the service key. Chat and everything else keep working; remove `media` from `CAMPUSOS_FLAGS` to hide the feature while fixing.

### Abuse or harassment report

1. Admin opens **Laporan** in the staff area, reads the item, and hides the message or removes the file with the takedown button.
2. If the person keeps offending, disable the account in **Pengguna**. Everything is in the audit log.
3. For threats to safety, preserve the evidence and contact the campus authorities.

### Erasure request (UU PDP)

Verify the requester by their signed-in session or their campus email. Account deletion is self-service (30-day grace, then `npm run user:purge-deleted`, which removes stored files before the rows). For an immediate erasure the owner runs the purge after the grace period is waived by setting the request date back in the database, then confirms the storage prefix `media/<userId>/` is empty. If storage is unavailable the purge keeps the account and exits non-zero; rerun it after fixing storage. Reply within 3 x 24 hours acknowledging the request and complete it within 30 days. Record it in the privacy request log.

### Scheduled jobs (until a scheduler exists)

| Command | Frequency |
|---|---|
| `npm run user:purge-deleted` | Weekly |
| `npm run chat:purge-old` | Weekly |
| `npm run audit:purge-old` | Monthly |

All accept `-- --dry-run`. Run with the production `DIRECT_URL` and (for chat) the Supabase variables.

### Operator checklist before beta

Migrations applied (Preview first), env vars set, flags set, first admin granted with `npm run user:set-role`, mobile OAuth client re-provisioned, restore drill done, load test run on Staging, Sentry DSN configured, privacy contact mailbox monitored.


## Releasing

### Web release

1. Merge reviewed changes to `main`; verify the required **Web checks** pass.
   - Release gate for migrations: if the PR adds `prisma/migrations`, the owner first confirms `npm run db:check` is clean against the target database and applies the migration (WORKFLOW.md section 9). A merge to `main` deploys immediately, so the schema must already be compatible.
2. Update `CHANGELOG.md` under `Unreleased` with user-facing changes. Once a release is approved, move those notes into a dated `X.Y.Z` section and update the app version only when the product version is intentionally changed.
3. Create an annotated SemVer tag (`vX.Y.Z`) on the reviewed commit and publish a GitHub Release using the matching changelog section. Do not create tags/releases as part of routine deployment preparation.
4. Deploy through Vercel and follow [Deployment](WORKFLOW.md), including database migration and smoke checks.

Release history reset (2026-12-26): when the project was shelved, the legacy `v1.x` tags and the single legacy GitHub Release were deleted and one release, `v0.1.0`, was created from `main`. The product code is the v2 line (see the draft notes in SPEC.md) but was never publicly launched, so the public version restarts at `0.1.0`. Android `pubspec.yaml` still says `1.0.0+1`; no APK was published.

### Android release

Android release signing and publication are a separate process. Do not publish a build until a production signing key, package identity, OAuth configuration, and store or APK distribution approval are verified. For an approved APK release, publish the APK asset and update `public/downloads/android.json` with its version, URL, byte size, SHA-256, minimum Android version, and release notes. Verify the public metadata and checksum against the exact uploaded artifact. Do not set a download URL before the signed artifact is available.

### Launch checklist

The 2.0.0 draft notes are in [SPEC.md](SPEC.md).

- Staging soak: run the release candidate on Staging with migrations and real configuration for at least one week; watch errors, function duration and rate-limit hits. Checklist: [WORKFLOW.md](WORKFLOW.md).
- Limited beta: invite one class (lecturer, assistant and students), collect issues through the support email, fix blockers.
- Run the restore drill and the staging load test (WORKFLOW.md, WORKFLOW.md).
- Complete the Production environment setup and smoke checks in [Deployment](WORKFLOW.md).
- Have the Privacy and Terms drafts reviewed (PRD.md lists the open items) before inviting real users.
- Verify the first admin account is provisioned securely and can rotate its temporary password.
- Confirm monitoring/alert ownership and a support contact before broad rollout.
- Keep Preview isolated from real student data.

### Recommended protection for `main`

These settings are documentation only. Apply them in GitHub repository settings after the CI workflows are available; this task does not change repository rules.

In **Settings → Rules → Rulesets**, create a branch ruleset targeting `main` with these options:

- Require a pull request before merging.
- Set required approving reviews to **0** so the repository owner can self-merge after completing the documented review.
- Require status checks to pass before merging, and select **Web checks**. This workflow runs for every pull request and covers lint, typecheck, tests, and build.
- Do not require **Android checks** as a universal status check. That workflow is path-filtered and does not run for unrelated web-only or documentation-only pull requests.

Do not require branches to be up to date unless the team later decides to accept the additional update requirement. No deployment or tag is part of this protection setup.


## Backup and restore

### What is backed up

| Data | Where | Mechanism |
|---|---|---|
| PostgreSQL (all application data) | Neon | Automatic history for point-in-time restore (window depends on the Neon plan: check it and record it below) |
| Uploaded files | Supabase Storage bucket | Bucket is private; enable Supabase backups if on a paid plan, otherwise files are not recoverable after deletion |
| Source code and migrations | GitHub | Git history |
| Secrets | Vercel and the owner's password manager | Not in the repository |

Account deletion and retention jobs delete data permanently; they are intentional and are not undone by restoring a backup older than the deletion unless re-applied (see "After a restore").

### Restore procedure (database)

1. Declare the incident (WORKFLOW.md) and put the app in a safe state: remove `chat`, `media` and `signup` from `CAMPUSOS_FLAGS` and redeploy, or pause writes.
2. In Neon, create a **branch from the chosen point in time** (before the damage). Do not overwrite production in place.
3. Check the branch: row counts of `user`, `enrollment`, `grade`, `message`; latest `audit_log` timestamp; `prisma migrate status` against the branch URL using `DIRECT_URL`.
4. Point Vercel `DATABASE_URL` and `DIRECT_URL` to the branch (or promote it as the primary branch), redeploy, and run the smoke checks in WORKFLOW.md section 5.
5. Keep the damaged branch until the review is finished.

### After a restore

- Re-run retention jobs in dry-run mode first: `npm run user:purge-deleted -- --dry-run` and `npm run chat:purge-old -- --dry-run`. Accounts deleted after the restore point must be deleted again (check the incident note for the list).
- Revoke all sessions if the incident involved credentials.
- Files deleted from storage after the restore point stay deleted; messages that referenced them show no attachment.

### Restore drill (do before beta, then every 6 months)

Run against a Neon **branch of Staging**, never Production.

1. Note the time `T0` and a known row count (for example users and messages).
2. Delete a few synthetic rows in the staging database.
3. Create a branch at `T0`, connect to it, verify the rows and that `prisma migrate status` is clean.
4. Point a Preview deployment at the branch and sign in with a test account.
5. Record the results below, including how long it took.

| Date | Environment | Restore window checked | Time to restore | Result | Notes |
|---|---|---|---|---|---|
| (not yet performed: needs the owner's Neon access) | | | | | |


## Incident response

Owner of the process: the repository owner (default contact alfizilham@gmail.com). Keep this short enough to follow under stress.

### Severity

| Level | Examples | Target response |
|---|---|---|
| SEV1 | Personal data exposed or suspected, account takeover at scale, admin compromise, production data loss | Start within 1 hour |
| SEV2 | Login, chat or uploads down for most users, wrong grades shown, failed migration | Start within 4 hours |
| SEV3 | Single feature degraded, a few users affected | Next working day |

### Steps

1. **Detect and declare.** Anyone who suspects an incident tells the owner. The owner assigns a level and opens a private incident note (time, what was seen, who is handling it).
2. **Contain.** Pick the least destructive action that stops the harm: switch a feature flag off in `CAMPUSOS_FLAGS` and redeploy; disable affected accounts (`/staff/pengguna`); rotate the exposed secret (see WORKFLOW.md); revoke sessions; roll back the deployment on Vercel.
3. **Preserve evidence.** Do not delete logs or rows. Export the relevant audit log entries and Vercel logs before changing anything. Never paste secrets or personal data into tickets or chat.
4. **Fix and verify.** Fix on a branch, test, deploy to Preview, then Production. Confirm the symptom is gone.
5. **Notify.** For SEV1 involving personal data, notify affected people and the supervisory authority as required by UU No. 27 Tahun 2022 (Perlindungan Data Pribadi): in writing, no later than 3 x 24 hours after discovery, stating which data, when, how it happened, what was done and who to contact. Legal review of the notice is recommended. For lower levels, post a short status note to users.
6. **Review.** Within 5 working days write a blameless review: timeline, root cause, what worked, actions with owners. Add missing tests, alerts or runbook steps. Update ARCHITECTURE.md if a new risk was found.

### Reporting a vulnerability

Reporters use GitHub private vulnerability reporting (see `ARCHITECTURE.md`). Acknowledge within 3 days, fix high severity within 14 days, and credit the reporter if they wish.


## Staging soak checklist

Run the release candidate on Staging for at least one week before the limited beta (WORKFLOW.md). Staging is the Vercel Preview environment backed by its own Neon branch; never copy production data into it.

### 1. Prepare

- [ ] Neon `staging` branch migrated (`npm run db:migrate` with the staging `DIRECT_URL`) and `npm run db:check` clean.
- [ ] Preview environment variables set: `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, HTTPS `BETTER_AUTH_URL`, and the optional keys for the features under test (Supabase, Resend sandbox, Sentry, Turnstile test keys).
- [ ] One stable Preview origin is used, because trusted origins are exact.
- [ ] `CAMPUSOS_FLAGS` enables the modules under test; `CAMPUSOS_ALLOW_SEED` is never set in Vercel.
- [ ] Synthetic accounts exist for student, assistant, lecturer and admin, with a class, an assignment, a chat and a few files.
- [ ] Deployment uses the release candidate commit; record it in the table below.

### 2. Daily checks (one row per day)

- [ ] `GET /api/health` and `GET /api/v1/health` return 200.
- [ ] Sentry (or Vercel logs) shows no new recurring 5xx; error rate under 1%.
- [ ] Function duration and database connections are flat (Neon dashboard, Vercel functions).
- [ ] 429 rate-limit count is expected; no legitimate flow is blocked.
- [ ] Sign-in, sign-out, password reset and email delivery work.
- [ ] `npm run chat:purge-old -- --dry-run` and `npm run user:purge-deleted -- --dry-run` run without errors.
- [ ] Storage upload and signed download work; no orphaned object growth visible in the bucket.

### 3. Role exercises (once during the soak)

- [ ] Student: sign-up with a synthetic `ac.id` address, verify, onboarding, KRS add/drop, QR check-in from the camera link, submit and view a grade, export data, request and cancel deletion.
- [ ] Assistant: lab schedule and attendance.
- [ ] Lecturer: roster, announcement, attendance session with QR, grade a submission, RPS and contract edits.
- [ ] Admin: role approval, CSV import dry run and commit, news publish, moderation hide/restore, audit log.
- [ ] Chat and media abuse cases: block, report, oversized upload, stranger gets 404.
- [ ] Android app against the staging API (Mobile Agent's scope): sign in through the system browser and exercise one read and one write.

### 4. Drills before exiting the soak

- [ ] Load test on Staging following WORKFLOW.md (owner-approved; never Production). Record p50/p95/p99 and error rate.
- [ ] Restore drill following WORKFLOW.md against a branch of Staging. Record the time to restore.
- [ ] Roll back the Preview deployment once and confirm the previous version still works with the migrated schema.

### 5. Exit criteria

- No open blocker from the exercises above.
- Error rate, p95 latency and 429s within the WORKFLOW.md targets for a week.
- Load test and restore drill recorded.
- Known limitations listed in the 2.0.0 release notes are unchanged or explained.

### Record

| Date | Environment | Commit | Result | Notes |
|---|---|---|---|---|
| (not yet performed: needs the owner's Staging environment) | | | | |


## Penetration test checklist

Use before and during an external penetration test or a red-team engagement. The threat model (`ARCHITECTURE.md`) defines the assets; this checklist covers preparation, scope and closure.

### 1. Decide and contract

- [ ] Owner approves the test, budget and vendor; a signed rules-of-engagement document exists.
- [ ] Test window and emergency contact on both sides are agreed.
- [ ] Severity scale and report format are agreed (CVSS is a suggestion, not a requirement).
- [ ] Retest of fixed findings is included.

### 2. Scope

In scope by default:

- The web app at the staging origin and, read-only, the production origin.
- The `/api/v1` REST API and Better Auth web endpoints.
- The mobile OAuth client (PKCE, redirect URI handling), not the Android binary unless the Mobile Agent ships one for review.
- Admin and staff areas, file upload/download, chat, CSV import.
- Session and cookie handling, CSP and security headers.

Out of scope unless separately approved:

- Vercel, Neon, Supabase, Resend, Cloudflare infrastructure.
- Denial of service, brute-force spam and social engineering of staff.
- Real student data or real accounts; the test uses synthetic accounts.

### 3. Provide to the tester

- [ ] Staging URL with a stable HTTPS origin and the staging Neon branch.
- [ ] Synthetic accounts for student, assistant, lecturer and admin (never the owner's account).
- [ ] `docs/openapi.yaml`, `ARCHITECTURE.md`, `ARCHITECTURE.md` and this checklist.
- [ ] Feature flags enabled for the modules in scope.
- [ ] Monitoring contact: Sentry and Vercel logs are watched during the test; the tester's traffic is expected.
- [ ] A private channel for findings and a shared notes/evidence location.

### 4. Focus areas (map findings to the threat model)

- [ ] Authentication: credential stuffing, reset poisoning via Host header, MFA absence, session fixation, logout and password-change invalidation.
- [ ] Authorization: horizontal IDOR on every owner-scoped resource, vertical escalation into staff/admin, role checks enforced in services.
- [ ] OAuth/mobile: redirect URI validation, PKCE, scope confusion, token audience.
- [ ] Injection: SQL/NoSQL, SSTI in templates, XSS in chat/news/file names, CSV formula injection, SSRF in URLs and PDF/report generation.
- [ ] Files: type/magic-byte bypass, oversized uploads, signed URL scope and lifetime, storage key traversal.
- [ ] Business logic: KRS limits, double enroll, attendance replay, grading permissions, import dry-run vs commit.
- [ ] Abuse controls: rate limits, blocks/reports, duplicate messages.
- [ ] Secrets and configuration: exposed env, source maps, debug endpoints, stack traces.
- [ ] Privacy: export completeness, deletion, retention.

### 5. During the test

- [ ] Confirm the tester is using staging; production stays read-only.
- [ ] No destructive testing (delete data, ransomware simulation) without explicit approval.
- [ ] Critical findings are reported immediately, not only in the final report.
- [ ] Preserve evidence (requests, responses, logs) without real personal data.

### 6. After the test

- [ ] Triage every finding in the tracker; duplicate/known items are linked to existing issues.
- [ ] Fix criticals and highs before the public launch; mediums have a dated plan.
- [ ] Retest fixed findings with the same tester when possible.
- [ ] Update the threat model with new threats and controls.
- [ ] Rotate any secret the test exposed.
- [ ] Record the report location and the retest result in the v2.0.0 launch tracker.
