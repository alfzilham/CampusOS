# Konteks CampusOS

Orientasi ringkas untuk kontributor dan agen. Arsitektur aktual ada di [ARCHITECTURE.md](ARCHITECTURE.md), kontrak API di [openapi.yaml](openapi.yaml), dan status migrasi di [SPEC.md](SPEC.md).

## Produk dan status

CampusOS adalah workspace akademik web berbahasa Indonesia untuk mahasiswa, asisten lab, dosen dan admin. Semua layar web membaca API server; mode demo web dihapus di v2.0.0. Fondasi server menyediakan login web, OAuth mobile, profil, preferensi notifikasi, serta API baca tugas, jadwal, kelas, metadata modul akademik, dan notifikasi di `/api/v1`. Jadwal harian/semester, kalender, layar kelas, inbox dan preferensi notifikasi, serta hub MyAcademic memakai API dalam server mode. Berita, obrolan, media, Jelajah, RPS, kontrak kuliah, dan presensi asisten belum memiliki API/sumber yang disetujui; server mode menampilkan batas atau state kosong, bukan fixture akun. Komentar, lampiran, unggahan, dan pengumpulan tugas juga belum didukung. API memerlukan PostgreSQL yang sudah dimigrasikan dan akun yang diprovisikan. Tidak ada integrasi resmi ke SIM Kuliah, EdLink, Google Classroom, atau layanan AI.

Stack: Next.js App Router, React, TypeScript, Tailwind CSS v4, PostgreSQL/Neon, Prisma 7, Zod, Better Auth, npm. Gunakan Node.js 20.19 atau lebih baru.

## Istilah

| Istilah | Arti di CampusOS |
|---|---|
| Absensi | Kehadiran per sesi kelas, dicatat lewat kode QR berputar atau ditandai dosen/asisten. |
| Kelas | Kelas (offering) semester yang diikuti, diajar atau diasisteni akun. |
| RPS | Rencana Pembelajaran Semester; halaman hanya menampilkan metadata dan berkas contoh. |
| Kontrak kuliah | Informasi kontrak mata kuliah; detail resmi belum tersedia. |
| Asisten lab | Peran dengan halaman jadwal dan absensi; konten server belum tersedia. Guard web membatasi UI, bukan otorisasi API. |
| Semester | Periode akademik contoh untuk filter jadwal, kelas, RPS, dan kontrak. |
| MyAcademic | Hub pintasan; modul yang belum didukung menampilkan placeholder. |
| Seed | Data sintetis untuk lingkungan lokal atau staging (`prisma/seed.ts`), tidak pernah di Production. |

## Peta repo

- `src/app/`: route entry App Router. Grup `(public)` berisi landing, docs, dan changelog; `app/` adalah UI aplikasi setelah autentikasi; `login/` untuk masuk dengan akun CampusOS; `staff/` untuk dosen dan admin.
- `src/views/`: screen React. `src/components/`: UI bersama dan komponen per domain. `src/layouts/`: shell publik dan aplikasi.
- `src/lib/`: route metadata, dokumentasi in-app, format tanggal, klien API, state aplikasi dan adapter navigasi.
- `src/app.css`: token Tailwind v4, reset global, motion, fokus, dan komponen prose.
- `public/`: manifest, service worker, dan aset web/PWA. `assets/branding/`: sumber logo yang dipakai web dan disiapkan untuk klien lain.
- `docs/`: audit referensi, spesifikasi, rancangan, alur, dan panduan kontribusi.
- `prisma/`: schema, migrasi, dan seed term, kuliah, event jadwal, serta tugas fiktif.
- `src/server/`: konfigurasi tervalidasi, auth, akses Prisma, model, service, controller, serta envelope HTTP. Modul ini server-only.
- `src/app/api/v1/`: route handlers tipis untuk auth, profil/preferensi, tugas, jadwal, kelas, katalog akademik, dan notifikasi.

## Route utama

Public: `/`, `/docs`, `/docs/:slug`, `/changelog`, `/changelog/:version`, `/login`.

App: `/app`, `/app/jadwal`, `/app/jadwal/semester`, `/app/kalender`, `/app/absensi`, `/app/rps`, `/app/kontrak-kuliah`, `/app/asisten-lab/{absensi,jadwal}`, `/app/kelas`, `/app/kelas/arsip`, `/app/kelas/:id`, `/app/kelas/:id/presensi`, `/app/tugas`, `/app/tugas/:id`, `/app/lainnya`, `/app/jelajah`, `/app/obrolan/:id`, `/app/berita/:id`, `/app/profil`, `/app/akun`, `/app/pengaturan`, `/app/notifikasi`, `/app/media`, `/app/akademik/:module`, `/app/alat-belajar`, `/app/bantuan`, `/app/sosial`, dan `/app/install`. Detail dan daftar obrolan/berita masing-masing juga punya route tanpa ID. Route implementation source of truth: `src/lib/routes.ts` plus `src/app/` wrappers.

## Conventions and limits

- Follow root `AGENTS.md`; keep App Router pages thin and screens in `src/views/`.
- Keep synthetic sample records only in `prisma/seed.ts` and e2e helpers. Never place real student records, credentials, or vendor secrets in source.
- Indonesian is the user-facing language. Use Asia/Jakarta and 24-hour time for sample academic dates.
- Clearly label simulated actions and data. The prototype must not imply official attendance, submissions, grades, or integrations.
- API contract and database migration state must be updated together in `docs/openapi.yaml` and `docs/SPEC.md` as endpoints ship.

## Commands saat ini

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm run test
npm run build
```

Salin `.env.example` menjadi `.env.local`, lalu isi Neon pooled `DATABASE_URL`, direct `DIRECT_URL` dan secret auth (mode demo web dihapus di v2.0.0). Jalankan `npm run db:migrate`; seed memerlukan `CAMPUSOS_SEED_USER_ID` yang menunjuk akun student yang sudah diprovisikan. Setelah memperbarui OAuth scopes, jalankan kembali `npm run auth:provision-mobile` dan minta akun mobile memberi consent ulang. Pendaftaran mandiri memakai email ac.id dan dikendalikan flag `signup`.

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npm run db:migrate
npm run db:seed
npm run auth:provision-mobile
```

Perintah mobile juga memerlukan `CAMPUSOS_MOBILE_REDIRECT_URI` dan database siap. Seed berisi tugas sintetis dan tidak membuat akun. Lihat [README.md](../README.md) untuk setup serta [ARCHITECTURE.md](ARCHITECTURE.md) untuk batas auth/API.

## Aplikasi Android

`android/` adalah proyek Flutter terpisah untuk Android, bukan wrapper WebView. Aplikasi menggunakan REST `/api/v1` untuk resource yang sudah tersedia dan mempunyai mode demo eksplisit dengan fixture fiktif. Saat ini semua tujuan navigasi utama web memiliki rute Android, tetapi kesetaraan rute tidak berarti semua fitur siap produksi: beberapa halaman masih demo, placeholder, atau menampilkan batas API.

- Flutter root: `android/`; panduan setup dan build: [`android/README.md`](../android/README.md).
- Fitur mengikuti `lib/features/<feature>/{data,domain,presentation}`; layanan bersama ada di `lib/core/`.
- Bahasa UI: Bahasa Indonesia. Format lokal: `id_ID`, zona akademik: `Asia/Jakarta`.
- Autentikasi server memakai OAuth authorization code + PKCE dan token Bearer; token disimpan dengan secure storage Android. Mode demo tidak memakai kredensial akun.
- API lokal emulator: `http://10.0.2.2:3000`; produksi wajib HTTPS dan `CAMPUSOS_DEMO_MODE=false`.
- Application ID saat ini `com.campusos.app`; pemilik harus mengonfirmasi sebelum rilis publik pertama.
- Data contoh hanya ada di seed lokal/staging dan tes; data di Production berasal dari pengguna, dosen dan admin kampus.

Rencana menuju penggunaan produksi perlu menyelesaikan kebijakan identitas dan provisioning akun, sumber data resmi/izin akses, API untuk fitur yang masih simulasi, privasi/retensi, monitoring, dan rilis/signing. Lihat [PRD](PRD.md), [SPEC](SPEC.md), dan [ARCHITECTURE](ARCHITECTURE.md) untuk status serta urutan kerja; tidak ada asumsi bahwa keputusan tersebut sudah disetujui.
