# SPEC — CampusOS

Spesifikasi ini membedakan implementasi prototipe, fondasi backend, dan migrasi modul. `src/lib/fixtures.ts` adalah sumber data layar saat ini. Tidak ada klaim data resmi.

## Perilaku per modul

| Modul | Perilaku yang diminta | Batas atau validasi |
|---|---|---|
| Login | Masuk, keluar, sesi kedaluwarsa, return ke route app. | Prototipe menerima email/NIM dan teks kata sandi apa pun; tidak memvalidasi ke server. Backend harus membatasi percobaan dan memberi error generik. |
| Tugas | Daftar menurut status, detail, tenggat, komentar dan lampiran. | Demo tidak mengunggah berkas. Kepemilikan tugas wajib dibatasi per user; aturan submission TBD. |
| Profil/akun | Lihat identitas dan opsi akun. | Field yang dapat diedit serta verifikasi identitas TBD. |
| Jadwal/kalender | Agenda harian, filter semester, kalender mingguan. | Zona waktu dan sumber jadwal resmi perlu disepakati; demo memakai Asia/Jakarta. |
| Kelas | Kelas aktif/arsip, detail, peserta dan presensi ringkasan. | Query kelas/peserta harus menghormati keanggotaan dan izin user. |
| Absensi | Tampilkan status, eligible window, dan riwayat sesuai role. | Tidak ada aksi resmi sampai kebijakan, provider, audit, dan anti-abuse disetujui. Asisten terpisah dari mahasiswa. |
| Notifikasi | Daftar, status baca, deep link. | User hanya dapat membaca/mengubah notifikasinya. Kanal push belum ditetapkan. |
| Berita | Daftar/detail konten. | Pemilik/editor dan sumber konten TBD. |
| Modul tersisa | RPS, kontrak, Jelajah, obrolan, media, akademik, alat belajar, sosial, PWA. | Data dan integrasi masih fixture atau placeholder; spesifikasi endpoint setelah prioritas pemilik. |

## Model domain konseptual

Ringkasan ini bukan schema database. Entitas yang tampak di fixture meliputi user/role, semester, course/class, jadwal, task, attendance, RPS/contract metadata, conversation/message, notification, news, media, preference, dan release/docs. Kunci, nullable fields, relasi, retensi, serta audit fields akan ditentukan pada Prisma schema dan migrasi.

## Izin peran

| Aksi | Mahasiswa | Asisten lab |
|---|---|---|
| Data profil, tugas, notifikasi milik sendiri | Milik sendiri | Milik sendiri |
| Data kelas yang terdaftar | Sesuai membership server | Sesuai membership server |
| Route jadwal/absensi asisten | Ditolak server | Hanya data penugasan asisten sendiri |
| Aksi administratif atau lintas-user | Tidak diberikan | Tidak diberikan kecuali role terpisah disetujui |

Tabel ini adalah batas target; guard UI saat ini bukan otorisasi.

## API contract summary

Target: JSON REST, prefix `/api/v1`, autentikasi web cookie dan klien mobile Bearer, satu format envelope/error, pagination, validasi Zod, dan pemeriksaan ownership/role pada setiap query. Rincian schema, status code, token expiry/rotation, CSRF, rate limit, serta endpoints akan ditetapkan bersama fondasi Phase 4 di `docs/openapi.yaml`. Sebelum PR fondasi digabung, kontrak ini **belum tersedia untuk klien**.

## Status migrasi

| Modul | Status data | API | Selesai |
|---|---|---|---|
| Auth dan tugas | Fixture/demo | Direncanakan di issue #2 | Belum |
| Profil | Fixture/demo | Belum | Belum |
| Jadwal dan kalender | Fixture/demo | Belum | Belum |
| Kelas dan arsip | Fixture/demo | Belum | Belum |
| Absensi mahasiswa dan asisten | Fixture/demo | Belum | Belum |
| Notifikasi | Fixture/demo | Belum | Belum |
| Berita | Fixture/demo | Belum | Belum |
| RPS, kontrak, komunikasi, media, modul lainnya | Fixture/demo atau placeholder | Belum | Belum |

Perbarui tabel ini dan OpenAPI pada PR yang memigrasikan modul terkait.
