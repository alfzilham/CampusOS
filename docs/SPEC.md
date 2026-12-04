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

REST memakai `/api/v1`; resource web menerima session cookie, sedangkan mobile memakai OAuth authorization code + PKCE dan Bearer JWT dengan scope `profile:read`, `tasks:read`, `schedule:read`, `notifications:read`, `notifications:write`, atau `academic:read` sesuai endpoint. Envelope REST, error, pagination, status code, dan endpoint terperinci ada di [openapi.yaml](openapi.yaml). OAuth protocol routes mempertahankan format protokol Better Auth. Di server mode, Android memakai endpoint baca untuk beranda, tugas, profil, jadwal, kalender mingguan, dan notifikasi; web membaca profil, daftar/detail tugas, kalender, kelas, dan notifikasi melalui API. API menyediakan metadata katalog MyAcademic, tetapi Android saat ini belum meminta scope `academic:read` sehingga server-mode mobile belum dapat mengandalkannya. Tujuan modul akademik tetap placeholder tanpa integrasi resmi. Belum ada database yang dimigrasikan di lingkungan ini.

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
| MyAcademic hub | Demo uses fixture metadata. The API provides the authenticated module catalog. | `GET /api/v1/academic/modules` and `GET /api/v1/academic/modules/{slug}` (`academic:read`) | Android `AuthService.oauthScopes` currently omits `academic:read`; update the requested/provisioned scope before claiming Android server-mode reads. Module destinations remain placeholders without official campus integrations. |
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
| MyAcademic | Partial (#75, PR #76) | Catalogue API and demo UI exist, but the Android OAuth scope list omits `academic:read`; fix the client and provisioned scope before server-mode use. Module pages remain explicit placeholders pending official integrations. |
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

## Spesifikasi kesiapan Android produksi

Status **Complete** pada tabel mobile di atas berarti slice UI/API yang disebut tersedia sesuai batasnya; status tersebut bukan pernyataan siap produksi. Seluruh mode demo memakai data fiktif. Data demo tidak boleh ditampilkan sebagai rekam akademik atau dipakai dalam build produksi.

### Sumber data dan status saat ini

| Area Android | Perilaku server yang tersedia | Batas produksi / pekerjaan tersisa |
|---|---|---|
| Auth dan profil | OAuth native authorization code + PKCE, token Bearer, refresh, logout/revoke; `GET /api/v1/me` | Provisioning dan proofing identitas akun, pemulihan akun, dukungan pengguna serta kebijakan sesi belum ditetapkan. |
| Home, tugas, jadwal, kalender | Baca profil/tugas, terms/courses/events jadwal dan kalender owner-scoped sesuai kontrak OpenAPI | Sumber produksi, jaminan kelengkapan data, refresh/staleness, dan operasi pemilik belum dibuktikan; pengubahan tugas, lampiran, komentar, dan submit belum tersedia. |
| Kelas | Baca daftar, detail dan arsip yang dibatasi kepemilikan | Roster dan data partisipan menunggu kebijakan/endpoint; presensi resmi tidak tersedia. |
| Notifikasi | Baca inbox, ubah status baca, tandai semua terbaca | Belum ada producer yang mengisi notifikasi dan belum ada kanal push. |
| Modul akademik/MyAcademic | API menyediakan katalog dengan `academic:read`; Android belum meminta scope itu. | Halaman tujuan masih placeholder tanpa integrasi kampus yang disetujui; tutup gap OAuth klien sebelum server-mode mobile. |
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

Issue terbuka berlabel `api` yang memblokir fitur produksi meliputi #83 (penugasan asisten), #73 (media), #70 (pesan), #67 (sumber Jelajah), #65 (kontrak kuliah), #29 (berita/notifikasi dan producer), #28 (kelas/presensi) dan #3 (dokumen RPS). Endpoint baru atau perubahan kontrak dibuat dalam PR web/API terpisah dan kontrak `openapi.yaml` diperbarui sebelum klien mengandalkannya. Tidak ada gap presensi yang diatasi lewat perubahan sisi Android saja.

Ada gap integrasi klien yang bukan API server: Android `AuthService.oauthScopes` belum meminta `academic:read`, walau scope dan endpoint katalog tertera pada OpenAPI. Catat dan tutup perubahan scope/provisioning dalam pekerjaan mobile tersendiri sebelum menandai MyAcademic server mode selesai.

### Gerbang penerimaan produksi

1. Semua data nyata berasal dari API/sumber yang pemiliknya menyetujui; tidak ada fallback diam-diam ke fixture.
2. Unit, widget, contoh payload OpenAPI, integration pada emulator, format, analyze, dan debug APK lulus; release build serta konfigurasi production diverifikasi di PR rilis.
3. Pengujian manual mencakup layar kecil/besar, light/dark, pembaca layar, konektivitas terputus, 401/403/429/5xx, refresh bersamaan, sesi kedaluwarsa, dan pemulihan setelah aplikasi dibuka ulang.
4. Aksi yang mengubah data memiliki konfirmasi, idempotency bila relevan, hasil server yang tegas, audit trail server, serta desain retry yang tidak menggandakan aksi.
5. UAT oleh pemilik produk/data dan persetujuan rilis direkam sebelum distribusi publik.
