# Konteks CampusOS

Ringkasan orientasi untuk kontributor dan agen. Untuk struktur backend yang direncanakan, lihat [ARCHITECTURE.md](ARCHITECTURE.md); status modul ada di [SPEC.md](SPEC.md).

## Produk

CampusOS saat ini adalah prototipe akademik web berbahasa Indonesia untuk mahasiswa dan asisten lab. Route Next.js merender UI React; data, autentikasi, dan tindakan masih demo berbasis fixture/browser. Tidak ada koneksi resmi ke SIM Kuliah, EdLink, Google Classroom, atau layanan AI. Perlakukan semua identitas dan record sebagai contoh.

Stack yang ada: Next.js App Router, React, TypeScript, Tailwind CSS v4, npm. Backend PostgreSQL (Neon), Prisma, Zod, dan API `/api/v1` adalah pekerjaan yang direncanakan, belum kontrak yang dapat dipakai klien.

## Istilah

| Istilah | Arti di CampusOS |
|---|---|
| Absensi | Catatan kehadiran kelas; saat ini hanya status dan simulasi demo. |
| Kelas | Mata kuliah atau ruang kelas pada fixture; konteks berbeda dari route kelas umum. |
| RPS | Rencana Pembelajaran Semester; halaman hanya menampilkan metadata dan berkas contoh. |
| Kontrak kuliah | Informasi kontrak mata kuliah; detail resmi belum tersedia. |
| Asisten lab | Peran demo dengan halaman jadwal dan absensi asisten. Guard web saat ini bukan otorisasi server. |
| Semester | Periode akademik contoh untuk filter jadwal, kelas, RPS, dan kontrak. |
| MyAcademic | Hub pintasan; modul yang belum didukung menampilkan placeholder. |
| Fixture | Data sintetis statis di repo untuk membuat prototipe bisa dicoba ulang. |

## Peta repo

- `src/app/`: route entry App Router. Grup `(public)` berisi landing, docs, dan changelog; `app/` adalah UI setelah login demo; `login/` adalah form demo.
- `src/views/`: screen React. `src/components/`: UI bersama dan komponen per domain. `src/layouts/`: shell publik dan aplikasi.
- `src/lib/`: route metadata, fixture, dokumentasi in-app, format tanggal, adapter navigasi, dan runtime demo.
- `src/app.css`: token Tailwind v4, reset global, motion, fokus, dan komponen prose.
- `public/`: manifest, service worker, dan aset web/PWA. `assets/branding/`: sumber logo yang dipakai web dan disiapkan untuk klien lain.
- `docs/`: audit referensi, spesifikasi, rancangan, alur, dan panduan kontribusi.
- `prisma/` dan `src/server/`: lokasi target untuk schema/migrasi dan lapisan server MVC ketika issue backend dikerjakan.

## Route utama

Public: `/`, `/docs`, `/docs/:slug`, `/changelog`, `/changelog/:version`, `/login`.

App: `/app`, `/app/jadwal`, `/app/jadwal/semester`, `/app/kalender`, `/app/absensi`, `/app/rps`, `/app/kontrak-kuliah`, `/app/asisten-lab/{absensi,jadwal}`, `/app/kelas`, `/app/kelas/arsip`, `/app/kelas/:id`, `/app/kelas/:id/presensi`, `/app/tugas`, `/app/tugas/:id`, `/app/lainnya`, `/app/jelajah`, `/app/obrolan/:id`, `/app/berita/:id`, `/app/profil`, `/app/akun`, `/app/pengaturan`, `/app/notifikasi`, `/app/media`, `/app/akademik/:module`, `/app/alat-belajar`, `/app/bantuan`, `/app/sosial`, dan `/app/install`. Detail dan daftar obrolan/berita masing-masing juga punya route tanpa ID. Route implementation source of truth: `src/lib/routes.ts` plus `src/app/` wrappers.

## Conventions and limits

- Follow root `AGENTS.md`; keep App Router pages thin and screens in `src/views/`.
- Keep synthetic sample records in `src/lib/fixtures.ts`. Never place real student records, credentials, or vendor secrets in source.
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

Backend/database commands are added with the server foundation; see `package.json` for the executable source of truth.
