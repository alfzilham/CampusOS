# Konteks CampusOS

Orientasi ringkas untuk kontributor dan agen. Arsitektur aktual ada di [ARCHITECTURE.md](ARCHITECTURE.md), kontrak API di [openapi.yaml](openapi.yaml), dan status migrasi di [SPEC.md](SPEC.md).

## Produk dan status

CampusOS adalah workspace akademik berbahasa Indonesia untuk mahasiswa, asisten lab, dosen dan admin. Semua layar web memakai API `/api/v1` yang didukung PostgreSQL; mode demo dan fixture web dihapus di v2.0.0 dan `CAMPUSOS_DEMO_MODE=true` ditolak saat startup. Akun memakai Better Auth (cookie web, OAuth + PKCE untuk Android). Data akademik (semester, kelas, KRS, nilai, presensi QR, kalender, keuangan baca-saja) dimasukkan staf/admin lewat UI atau impor CSV; mahasiswa membaca. Fitur sosial dan konten (Pesan/obrolan, Media, Berita, Jelajah) sudah dibangun, tetapi Pesan dan Media dikendalikan flag `chat` dan `media` yang belum dinyalakan di Production. Pendaftaran mandiri (email ac.id) dikendalikan flag `signup` dan belum aktif di Production karena email (Resend) dan Turnstile belum dikonfigurasi. Tidak ada integrasi resmi ke SIM Kuliah, EdLink, Google Classroom, atau layanan AI.

Proyek ini **disimpan (shelved)** pada 2026-12-26. Lihat [CHECKPOINT.md](CHECKPOINT.md) untuk status, cara melanjutkan, dan daftar pekerjaan tersisa.

Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, PostgreSQL/Neon, Prisma 7, Zod, Better Auth, Vitest, Playwright, npm. Gunakan Node.js 24.x (`engines` di `package.json`; CLAUDE.md menyebut 20.19+ sebagai minimum lokal).

## Istilah

| Istilah | Arti di CampusOS |
|---|---|
| Absensi | Kehadiran per sesi kelas, dicatat lewat kode QR berputar atau ditandai dosen/asisten. |
| Kelas | Kelas (offering) semester yang diikuti, diajar atau diasisteni akun. |
| RPS | Rencana Pembelajaran Semester; diedit dosen per kelas dan dibaca dosen, admin dan mahasiswa terdaftar. |
| Kontrak kuliah | Kontrak mata kuliah per kelas; diedit dosen, dibaca peserta kelas. |
| Asisten lab | Peran yang hanya mengelola kelas yang ditugaskan (jadwal lab, sesi absensi). Otorisasi ditegakkan di service, bukan hanya guard UI. |
| Semester | Periode akademik (jendela KRS, tanggal) yang dimasukkan admin. |
| MyAcademic | Hub pintasan; tujuan modul masih placeholder tanpa integrasi kampus. |
| Seed | Data sintetis untuk lingkungan lokal atau staging (`prisma/seed.ts`), tidak pernah di Production. |
| Flag | Sakelar fitur server di `CAMPUSOS_FLAGS`: `signup`, `roleRequests`, `chat`, `media`. Di Production semuanya mati kecuali dicantumkan. |
| OFDA / OMDA | Agen Opencode Fullstack / Mobile Developer yang mengerjakan web/API dan Android (riwayat kerja; tidak perlu untuk menjalankan proyek). |

## Peta repo

- `src/app/`: route entry App Router. Grup `(public)` berisi landing, docs, changelog, privacy dan terms; `app/` adalah UI mahasiswa/asisten setelah autentikasi; `login/`, `daftar/` dan alur reset kata sandi; `staff/` untuk dosen, asisten dan admin.
- `src/views/`: screen React. `src/components/`: UI bersama dan komponen per domain. `src/layouts/`: shell publik dan aplikasi.
- `src/lib/`: route metadata, dokumentasi in-app, format tanggal, klien API, state aplikasi dan adapter navigasi.
- `src/app.css`: token Tailwind v4, reset global, motion, fokus, dan komponen prose.
- `public/`: manifest, service worker, dan aset web/PWA. `assets/branding/`: sumber logo yang dipakai web dan disiapkan untuk klien lain.
- `docs/`: enam dokumen inti (ARCHITECTURE, PRD, SPEC, CONTEXT, DESIGN, WORKFLOW) ditambah CHECKPOINT, `openapi.yaml` dan `design/`.
- `prisma/`: schema (46 model), 21 migrasi, dan seed sintetis.
- `src/server/`: konfigurasi tervalidasi, auth, akses Prisma, model, service, controller, serta envelope HTTP. Modul ini server-only.
- `src/app/api/v1/`: route handlers tipis (101 `route.ts`) untuk me, tasks, schedule, classes, notifications, academic, lecturer, assistant, admin, chat, media, news, reports, public-config, health dan auth.

## Route utama

Sumber kebenaran: `src/lib/routes.ts`, `src/lib/staff.ts` dan wrapper di `src/app/`.

- Public: `/`, `/docs`, `/docs/:slug`, `/changelog`, `/changelog/:version`, `/privacy`, `/terms`, `/login`, `/daftar`, `/verifikasi-email`, `/lupa-kata-sandi`, `/atur-ulang-kata-sandi`.
- App (`/app/...`): `onboarding`, `jadwal`, `kalender`, `absensi`, `rps`, `kontrak-kuliah`, `kelas`, `tugas`, `jelajah`, `obrolan`, `berita`, `media`, `notifikasi`, `akademik`, `bimbingan`, `profil`, `akun`, `pengaturan`, `asisten-lab`, `bantuan`, `sosial`, `install`, `lainnya`.
- Staff (`/staff/...`): `kelas`, `bimbingan`, `asisten`, `pengguna`, `persetujuan`, `tugas-akhir`, `kalender`, `impor`, `berita`, `laporan`, `audit`, `akun`.

## Conventions and limits

- Follow root `AGENTS.md`; keep App Router pages thin and screens in `src/views/`.
- Keep synthetic sample records only in `prisma/seed.ts` and e2e helpers. Never place real student records, credentials, or vendor secrets in source.
- Indonesian is the user-facing language. Use Asia/Jakarta and 24-hour time for sample academic dates.
- Keep the UI honest about what is not integrated: nothing implies an official campus system or official attendance, grades, or integrations.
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

Salin `.env.example` menjadi `.env.local`, lalu isi Neon pooled `DATABASE_URL`, direct `DIRECT_URL` dan `BETTER_AUTH_SECRET` (minimal 32 karakter). Jalankan `npm run db:migrate`; seed memerlukan `CAMPUSOS_SEED_USER_ID` yang menunjuk akun student yang sudah diprovisikan. Setelah memperbarui OAuth scopes, jalankan kembali `npm run auth:provision-mobile` dan minta akun mobile memberi consent ulang. Pendaftaran mandiri memakai email ac.id dan dikendalikan flag `signup`.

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

`android/` adalah proyek Flutter terpisah untuk Android (`com.campusos.app`, versi 1.0.0+1 di `pubspec.yaml`), bukan wrapper WebView. Aplikasi memakai REST `/api/v1` dan masih punya mode demo lokal eksplisit (`--dart-define CAMPUSOS_DEMO_MODE`). Fitur Android: auth, beranda, tugas, jadwal, kalender, kelas, notifikasi, MyAcademic, berita, Jelajah, obrolan, media, RPS, kontrak, asisten lab, bantuan, dokumentasi, changelog, akun. Aksi tulis (daftar/keluar KRS, check-in QR, konsultasi, tugas akhir, join kelas) memakai scope `academic:write`; **belum diverifikasi di perangkat** untuk check-in dan join kelas.

- Flutter root: `android/`; panduan setup dan build: [`android/README.md`](../android/README.md).
- Fitur mengikuti `lib/features/<feature>/{data,domain,presentation}`; layanan bersama ada di `lib/core/`.
- Bahasa UI: Bahasa Indonesia. Format lokal: `id_ID`, zona akademik: `Asia/Jakarta`.
- Autentikasi server memakai OAuth authorization code + PKCE dan token Bearer; token disimpan dengan secure storage Android. Mode demo tidak memakai kredensial akun.
- API lokal emulator: `http://10.0.2.2:3000`; produksi wajib HTTPS dan demo mati.
- Application ID `com.campusos.app`. Keystore rilis berada di luar repo (lihat CHECKPOINT.md untuk lokasi cadangan; isinya tidak boleh masuk repo atau chat). Kunci tanda tangan tidak boleh dibuat ulang atau dipindahkan.
- Data contoh hanya ada di seed lokal/staging dan tes; data di Production berasal dari pengguna, dosen dan admin kampus.

Pekerjaan yang tersisa menuju rilis publik ada di [CHECKPOINT.md](CHECKPOINT.md) dan issue GitHub berjudul `[Langkah NN]`. Keputusan pemilik (identitas, retensi, sumber data resmi) tercatat di [PRD.md](PRD.md); status modul di [SPEC.md](SPEC.md); batas arsitektur di [ARCHITECTURE.md](ARCHITECTURE.md).
