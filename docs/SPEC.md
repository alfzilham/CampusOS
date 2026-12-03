# SPEC — CampusOS

Spesifikasi ini membedakan implementasi prototipe, fondasi backend, dan migrasi modul. `src/lib/fixtures.ts` adalah sumber data layar saat ini. Tidak ada klaim data resmi.

## Perilaku per modul

| Modul | Perilaku yang diminta | Batas atau validasi |
|---|---|---|
| Login | Masuk, keluar, sesi kedaluwarsa, return ke route app. | Demo menerima identitas fiktif; mode server memakai Better Auth untuk akun terprovisi, email/username (NIM), cookie web, dan OAuth native. Signup publik mati. |
| Tugas | Daftar menurut status, detail, tenggat, komentar dan lampiran. | GET daftar/detail API tersedia dan dibatasi owner. UI serta komentar/lampiran/submission masih fixture; aturan submission TBD. |
| Profil/akun | Lihat identitas dan opsi akun. | Field yang dapat diedit serta verifikasi identitas TBD. |
| Jadwal/kalender | Agenda harian, filter semester, kalender mingguan dengan agenda per tanggal. | Zona waktu dan sumber jadwal resmi perlu disepakati; demo memakai Asia/Jakarta. |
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

REST memakai `/api/v1`; resource web menerima session cookie, sedangkan mobile memakai OAuth authorization code + PKCE dan Bearer JWT dengan scope `profile:read`, `tasks:read`, atau `schedule:read` sesuai endpoint. Envelope REST, error, pagination, status code, dan endpoint terperinci ada di [openapi.yaml](openapi.yaml). OAuth protocol routes mempertahankan format protokol Better Auth. Di Android, beranda, daftar/detail tugas, profil/pengaturan, jadwal harian/semester, dan kalender mingguan memakai endpoint baca yang terdokumentasi pada server mode. Belum ada database yang dimigrasikan di lingkungan ini.

## Status migrasi

| Modul | Status data | API | Selesai |
|---|---|---|---|
| Auth | Demo fixture; server auth tersedia untuk akun yang diprovisikan | Better Auth cookie + OAuth/PKCE | Fondasi tersedia; provisioning akun belum ditetapkan |
| Tugas | Android reads API; web demo tetap fixture | GET list/detail dengan owner filter dan scope `tasks:read` | Android list/detail selesai (#27, PR #31); write, komentar, lampiran belum |
| Profil | Demo tetap memakai fixtures; server mode memakai profil akun terautentikasi | `GET /api/v1/me` mengembalikan nama, email, username/NIM, dan role | Identitas profil tersedia; program studi, foto profil, dan pengeditan belum didukung |
| Jadwal harian, semester, dan kalender | Demo memakai fixtures; server mode memakai term, course, dan event API milik akun | `GET /api/v1/schedule/terms`, `/courses`, `/events` (`schedule:read`) | Android day/semester selesai (#26, PR #32); kalender mingguan selesai (#37, PR #38) |
| Kalender | Fixture/demo | Jadwal event API tersedia; Android memakai API pada server mode | Android mingguan selesai (#37, PR #38); target sentuh dan label tanggal diperbaiki (#39, PR #40) |
| Kelas dan arsip | Fixture/demo | Belum | Belum |
| Absensi mahasiswa dan asisten | Fixture/demo | Belum | Belum |
| Notifikasi | Fixture/demo | Belum | Belum |
| Berita | Fixture/demo | Belum | Belum |
| RPS, kontrak, komunikasi, media, modul lainnya | Fixture/demo atau placeholder | Belum | Belum |

Perbarui tabel ini dan OpenAPI pada PR yang memigrasikan modul terkait.

## Status mobile Android

| Slice | Status | Catatan |
|---|---|---|
| Foundation, OAuth/PKCE, secure token refresh, profile/task reads, home shell | Complete (#24, PR #30 merged) |  |
| Schedule screens | Complete (#26, PR #32 merged) | Android day and semester views use merged owner-scoped schedule APIs. |
| Calendar | Complete (#37, PR #38 merged) | Uses the existing owner-scoped schedule events API; weekly date selection, agenda list, 48dp day controls, and full date semantics (#39, PR #40 merged). |
| Task list and detail | Complete (#27, PR #31 merged) | Paginated read API; no write, comment, attachment, or submission API exists. |
| Classes and attendance/presensi | Blocked on API (#28) | No class or attendance endpoints are in the current OpenAPI contract. |
| Notifications and news | Blocked on API (#29) | No notification or news endpoints are in the current OpenAPI contract. |
| Profile/settings | Complete (#33, PR #34 merged) | Profile uses merged `GET /api/v1/me`; appearance preference is local to the Android app. |
| Accessibility and light/dark themes | Complete (#41, PR #42 merged) | Theme semantic colors meet WCAG AA contrast checks; task status badges are covered in both themes. |
| Remaining web modules | Planned | Their API coverage and role gates remain TBD. |
