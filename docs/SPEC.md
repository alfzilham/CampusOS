# SPEC — CampusOS

Spesifikasi ini membedakan implementasi prototipe, fondasi backend, dan migrasi modul. Mode demo memakai data fixture; server mode memakai API untuk resource yang sudah dimigrasikan. Tidak ada klaim data resmi.

## Perilaku per modul

| Modul | Perilaku yang diminta | Batas atau validasi |
|---|---|---|
| Login | Masuk, keluar, sesi kedaluwarsa, return ke route app. | Demo menerima identitas fiktif; mode server memakai Better Auth untuk akun terprovisi, email/username (NIM), cookie web, dan OAuth native. Signup publik mati. |
| Tugas | Daftar, detail, tenggat, komentar dan lampiran. | Server mode memakai GET daftar/detail owner-scoped; demo mode tetap memakai fixture. Komentar, lampiran, unggahan, dan pengumpulan belum didukung API; aturan submission TBD. |
| Profil/akun | Lihat identitas dan opsi akun. | Field yang dapat diedit serta verifikasi identitas TBD. |
| Jadwal/kalender | Agenda harian, filter semester, kalender mingguan dengan agenda per tanggal. | Zona waktu dan sumber jadwal resmi perlu disepakati; demo memakai Asia/Jakarta. |
| Kelas | Daftar, arsip, dan detail kelas. | Server mode memakai data milik akun; roster peserta dan presensi belum tersedia karena kebijakan data belum disetujui. |
| Absensi | Mode demo menampilkan simulasi status dan aksi tanpa menyimpan presensi. | Server mode belum memiliki API riwayat atau aksi presensi; layar simulasi hanya tersedia dalam demo. Kebijakan dan model data masih menunggu persetujuan. |
| Notifikasi | Daftar, status baca, dan deep link milik akun. | Server mode web membaca dan mengubah status baca melalui API owner-scoped; demo memakai fixture. Kanal push belum ditetapkan. |
| Berita | Daftar/detail konten. | Pemilik/editor dan sumber konten TBD. |
| Modul tersisa | RPS, kontrak, Jelajah, obrolan, media, akademik, alat belajar, sosial, PWA. | Data dan integrasi masih fixture atau placeholder; spesifikasi endpoint setelah prioritas pemilik. |

## Model domain konseptual

Ringkasan ini bukan schema database. Entitas yang tampak di fixture meliputi user/role, semester, course/class, jadwal, task, attendance, RPS/contract metadata, conversation/message, notification, news, media, preference, dan release/docs. Kunci, nullable fields, relasi, retensi, serta audit fields akan ditentukan pada Prisma schema dan migrasi.

## Izin peran

| Aksi | Mahasiswa | Asisten lab |
|---|---|---|
| Data profil, tugas, notifikasi milik sendiri | Milik sendiri | Milik sendiri |
| Data kelas yang terdaftar | Sesuai membership server | Sesuai membership server |
| Layar asisten | Guard UI menolak role mahasiswa; simulasi hanya demo | Endpoint assignment dan presensi asisten belum tersedia; setiap API baru wajib menegakkan role dan owner di server |
| Aksi administratif atau lintas-user | Tidak diberikan | Tidak diberikan kecuali role terpisah disetujui |

Guard UI bukan otorisasi. Endpoint data yang tersedia memeriksa sesi/scope, role, dan owner di server; belum ada endpoint khusus assignment asisten atau presensi.

## API contract summary

REST memakai `/api/v1`; resource web menerima session cookie, sedangkan mobile memakai OAuth authorization code + PKCE dan Bearer JWT dengan scope `profile:read`, `tasks:read`, `schedule:read`, `notifications:read`, `notifications:write`, atau `academic:read` sesuai endpoint. Envelope REST, error, pagination, status code, dan endpoint terperinci ada di [openapi.yaml](openapi.yaml). OAuth protocol routes mempertahankan format protokol Better Auth. Di server mode, Android memakai endpoint baca untuk beranda, tugas, profil, jadwal, kalender mingguan, dan notifikasi; web membaca profil, daftar/detail tugas, kalender, kelas, dan notifikasi melalui API. Hub MyAcademic membaca metadata katalog melalui API. Tujuan modul akademik tetap placeholder tanpa integrasi resmi. Belum ada database yang dimigrasikan di lingkungan ini.

## Status migrasi

| Modul | Status data | API | Selesai |
|---|---|---|---|
| Auth | Demo fixture; server auth tersedia untuk akun yang diprovisikan | Better Auth cookie + OAuth/PKCE | Fondasi tersedia; provisioning akun belum ditetapkan |
| Tugas | Demo memakai fixture; web dan Android server mode membaca tugas milik akun | `GET /api/v1/tasks` dan `GET /api/v1/tasks/{taskId}` dengan owner filter dan scope `tasks:read` | Web list/detail (#56) dan Android list/detail (#27, PR #31); komentar, lampiran, unggahan, dan perubahan status belum didukung |
| Profil | Demo tetap memakai fixtures; server mode memakai profil akun terautentikasi | `GET /api/v1/me` mengembalikan nama, email, username/NIM, dan role | Identitas profil tersedia; program studi, foto profil, dan pengeditan belum didukung |
| Jadwal harian dan semester | Demo memakai fixtures; server mode Android memakai term, course, dan event API milik akun | `GET /api/v1/schedule/terms`, `/courses`, `/events` (`schedule:read`) | Android selesai (#26, PR #32); tampilan web masih fixture |
| Kalender | Demo memakai fixtures; server mode membaca acara jadwal dan tenggat tugas milik akun | `GET /api/v1/schedule/events` dan `GET /api/v1/tasks?dueFrom&dueTo` | Kalender web dimigrasikan (#8); Android mingguan selesai (#37, PR #38), aksesibilitas diperbaiki (#39, PR #40) |
| Kelas dan arsip | Demo memakai fixtures; server mode web dan Android membaca kelas milik akun | `GET /api/v1/classes` dan `GET /api/v1/classes/{classId}`; roster peserta dan presensi belum tersedia | Web selesai (#12); Android selesai (#47, PR #51) |
| Absensi mahasiswa dan asisten | Simulasi hanya dalam demo; server mode menjelaskan API belum tersedia | Belum ada | Belum; menunggu kebijakan dan model data (#14, #28) |
| Notifikasi | Demo memakai fixtures; server mode web dan Android membaca serta mengubah status notifikasi milik akun | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notificationId}`, `POST /api/v1/notifications/read-all` (`notifications:read`, `notifications:write`) | Web selesai (#52); Android selesai (#57, PR #59); belum ada producer |
| Berita | Fixture/demo | Belum | Belum |
| MyAcademic hub | Demo uses fixture metadata; server mode reads the authenticated module catalog API. | `GET /api/v1/academic/modules` and `GET /api/v1/academic/modules/{slug}` (`academic:read`) | Metadata API available; module destinations remain placeholders without official campus integrations. |
| RPS, kontrak, komunikasi, media, modul lainnya | Fixture/demo atau placeholder | Belum | Belum |

Perbarui tabel ini dan OpenAPI pada PR yang memigrasikan modul terkait.

## Status mobile Android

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
| MyAcademic | Complete (#75, PR #76) | Android reads the shared module catalog and detail metadata with `academic:read`; module pages remain explicit placeholders pending official integrations. |
| Alat belajar | Complete (#77, PR #78) | Android implements static learning previews only; no AI, upload, persistence, or learning-tools API is used. |
| Sosial | Complete (#79, PR #80) | Android shows an intentional empty state until official CampusOS accounts are verified; no unverified links or API are used. |
| Install | Complete (#81, PR #82) | Android explains the installed app, Chrome home-screen steps, offline behavior, and update distribution limits without simulating install/update actions. |
| Asisten lab | Complete for demo (#84, PR #85) | Android gates assistant schedule and read-only attendance screens by profile role; demo uses fictional fixtures, while server mode reports API gaps #28 and #83. |
| Dokumentasi | Complete (#86, PR #87) | Android includes searchable offline guides that explain feature behavior, access, and current API/prototype boundaries. |
| Changelog | Complete (#88, PR #89) | Android shows searchable, category-filtered local prototype notes and clearly states that it is not synchronized with GitHub Releases. |
| Kelola akun | Complete (#90, PR #91) | Android documents unconnected integrations, local appearance preferences, secure session storage, preference reset, and logout. |
| Bantuan | Complete (#92, PR #93) | Android offers searchable offline FAQs, a documentation link, and validated local-only sample feedback. |
| Notifications | Web inbox reads and updates owner-scoped API data in server mode; explicit demo mode uses fictional fixtures. | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notificationId}`, `POST /api/v1/notifications/read-all` (`notifications:read`, `notifications:write`) | API in #29 and web migration in #4; no notification source is configured. |
| News | Complete demo list/detail (#53, PR #55) | Fictional education examples only; campus news is empty and server mode explains the approved source/API gap tracked by #29. |
| Profile/settings | Complete (#33, PR #34 merged) | Profile uses merged `GET /api/v1/me`; appearance preference is local to the Android app. |
| Accessibility and light/dark themes | Complete (#41, PR #42 merged) | Theme semantic colors meet WCAG AA contrast checks; task status badges are covered in both themes. |
| Remaining web navigation modules | Complete (#90, PR #91; #92, PR #93) | Every destination in `src/lib/nav.ts` has an Android route equivalent; API-backed modules keep their prototype and API boundaries documented above. |
