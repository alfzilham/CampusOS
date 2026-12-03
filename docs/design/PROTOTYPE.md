# PROTOTYPE — CampusOS

## 1. Scope dan provenance

Layar dan perilaku di dokumen ini berasal dari prototipe interaktif frontend untuk mahasiswa, bukan LMS atau SIM kampus. `TERAMATI` berarti isi terlihat di screenshot; `USULAN` berarti layout, route, atau perilaku yang dirancang; `BELUM DIPUTUSKAN` berarti backend, API, integrasi, permission atau detail layar belum punya bukti. Route CampusOS yang terdaftar pada `src/app/` dan `src/lib/routes.ts` adalah route web aktual; semuanya berbeda dari URL asli layanan eksternal. Backend dan API `/api/v1` direncanakan di issue terpisah. Jangan menyalin informasi pribadi, nama, NIM, email, foto, tautan tugas asli, atau captcha dari screenshot. Gunakan fixture sintetis.

### Inventaris screenshot (27/27)

ID mengikuti urutan entry di ZIP asli. Nama file dipertahankan agar Claude bisa menemukan sumber dengan tepat. Satu screenshot dapat merepresentasikan state atau bagian dari halaman, bukan selalu route baru.

| ID | File asli | Sumber | Isi teramati | Screen/state |
|---|---|---|---|---|
| REF01 | `iPhone-14-PRO-simkuliah.usk.ac.id.png` | SIM | Login akun SIMPEG/KRS, user/password, verifikasi captcha | A01 |
| REF02 | `WhatsApp Image 2026-11-30 at 13.44.41 (2).jpeg` | EdLink | Detail kelas Pancasila, ringkasan kehadiran, tab Sesi/Asesmen/Peserta/Kelompok/Info, pencarian peserta | C03, C04 |
| REF03 | `WhatsApp Image 2026-11-30 at 13.44.41 (1).jpeg` | EdLink | Lainnya: Kelola Profil, Media Library, Kelola Akun, User Guide, Pengaturan, pertanyaan EdLink, Keluar, versi | O01, O05–O09, P02 |
| REF04 | `WhatsApp Image 2026-11-30 at 13.44.41.jpeg` | EdLink | Percakapan: daftar chat, search, tombol mulai chat | O03 |
| REF05 | `WhatsApp Image 2026-11-30 at 13.43.09 (2).jpeg` | EdLink | Kelas Akademik/Umum, periode, refresh kehadiran, kode/jadwal/metode/presensi kelas | C01 |
| REF06 | `WhatsApp Image 2026-11-30 at 13.43.09 (1).jpeg` | EdLink | Jelajah: Kelas Merdeka, kartu kursus, SPADA, CTA menemukan kelas | O02 |
| REF07 | `WhatsApp Image 2026-11-30 at 13.43.09.jpeg` | EdLink | Berita kampus empty dan Kabar EdLink, carousel artikel, lihat semua | H01, O04 |
| REF08 | `WhatsApp Image 2026-11-30 at 13.43.08.jpeg` | EdLink | Beranda: jadwal hari ini empty, MyAcademic shortcuts, header akun, notifikasi | H01, S01, O01, O10 |
| REF09 | `Screenshot 2026-11-30 230832.png` | Classroom | Setelan: toggle notifikasi email/komentar/tugas/undangan/pengingat dan notifikasi kelas | O07, O08 |
| REF10 | `Screenshot 2026-11-30 230825.png` | Classroom | Setelan profil, foto, pengelolaan akun, nama, notifikasi email | O05, O06, O07 |
| REF11 | `Screenshot 2026-11-30 230810.png` | Classroom | Kelas diarsipkan: empty state | C02 |
| REF12 | `iPhone-14-PRO-classroom.google.com (4).png` | Classroom | Detail tugas: judul, kelas, instruksi, poin, tenggat, komentar kelas, lampiran, tambah/buat, tandai selesai, komentar pribadi | T02 |
| REF13 | `iPhone-14-PRO-classroom.google.com (3).png` | Classroom | Daftar tugas: Ditugaskan/Belum Diserahkan/Selesai, filter kelas, kelompok deadline, accordion | T01 |
| REF14 | `iPhone-14-PRO-classroom.google.com (2).png` | Classroom | Gemini: bantu belajar, kuis, flashcard, panduan, gambar, notebook kelas, literasi, feedback | O11 |
| REF15 | `screencapture-classroom-google-u-1-calendar-this-week-course-all-2026-11-30-23_05_23.png` | Classroom | Kalender desktop mingguan, pilih semua kelas, navigasi minggu, event tugas | S03 |
| REF16 | `iPhone-14-PRO-classroom.google.com (1).png` | Classroom | Beranda: harus dikumpulkan segera, alat pembelajaran kelas, kelas dan tambah kelas | H01, C01 |
| REF17 | `iPhone-14-PRO-classroom.google.com.png` | Classroom | Drawer: Beranda, Kalender, Gemini, Daftar tugas, kelas terdaftar, arsip, Setelan | N01 |
| REF18 | `iPhone-14-PRO-simkuliah.usk.ac.id (10).png` | SIM | Jadwal Kuliah Asisten Lab: tabel kode/mata kuliah/pertemuan, legend status, empty | L02 |
| REF19 | `iPhone-14-PRO-simkuliah.usk.ac.id (9).png` | SIM | Absensi Asisten Lab: belum masuk waktu absen | L01 |
| REF20 | `iPhone-14-PRO-simkuliah.usk.ac.id (8).png` | SIM | Kontrak Kuliah: pilih semester, dropdown searchable, tabel sebagian terlihat | A04 |
| REF21 | `iPhone-14-PRO-simkuliah.usk.ac.id (7).png` | SIM | RPS: pilih semester, tampilkan data, search, daftar mata kuliah, unduh format RPS, pagination | A03 |
| REF22 | `iPhone-14-PRO-simkuliah.usk.ac.id (6).png` | SIM | Jadwal Kuliah Hari Ini: tanggal, search, page size, kode/mata kuliah/kelas/SKS, pagination | S01 |
| REF23 | `iPhone-14-PRO-simkuliah.usk.ac.id (5).png` | SIM | Jadwal Kuliah semester: filter, tampilkan data, daftar mata kuliah, search, pagination | S02 |
| REF24 | `iPhone-14-PRO-simkuliah.usk.ac.id (4).png` | SIM | Drawer dengan Jadwal Kuliah expand Semester/Hari Ini, Absensi, RPS, Kontrak, Asisten Lab | N01 |
| REF25 | `iPhone-14-PRO-simkuliah.usk.ac.id (3).png` | SIM | Drawer Jadwal Kuliah dan Asisten Lab collapsed | N01 |
| REF26 | `iPhone-14-PRO-simkuliah.usk.ac.id (2).png` | SIM | Header expanded: waktu, role mahasiswa, profil dropdown, status absensi di belakang | N01, A02 |
| REF27 | `iPhone-14-PRO-simkuliah.usk.ac.id (1).png` | SIM | Absensi: belum masuk waktu, petunjuk refresh jika jadwal sudah masuk | A02 |

Keterbatasan bukti: kontrak kuliah hanya terlihat filter dan bagian atas tabel; detail baris tidak terverifikasi. Asisten lab memperlihatkan keadaan belum waktu/empty. EdLink beberapa menu dan tab terlihat tanpa isi; shortcut terakhir MyAcademic tertutup overlay Daily Quest sehingga label lengkap belum bisa dipastikan. Screenshot tidak membuktikan API, autentikasi, role, integrasi atau alur server. Tidak ada alasan menduplikasi promosi/daily quest asli atau iklan vendor. Buat placeholder berlabel demo untuk layar menu yang tidak punya detail.

## 2. Sitemap dan route registry

Semua screen ID unik; route dinamis menggunakan mock ID. Public routes bebas login, app routes memakai demo auth guard. `N01` adalah state shell, bukan route baru. Group navigasi: Beranda, Jadwal, Kelas, Tugas, Lainnya. Halaman detail tetap menyorot parent yang tepat; akses langsung berfungsi. Tabel berikut juga menjadi coverage checklist Claude Design.

| ID | Route | Halaman dan struktur konten | Bukti dan tingkat |
|---|---|---|---|
| P01 | `/` | Landing: header, hero, preview, manfaat, fitur, cara penggunaan, FAQ, footer | USULAN diminta |
| P02 | `/docs` | Docs intro, search, sidebar topik, kartu panduan | USULAN diminta; REF03 user guide |
| P03 | `/docs/:slug` | Breadcrumb, article, TOC, prev/next, callout | USULAN diminta |
| P04 | `/changelog` | Version feed, search/filter, latest, last sync, release link | USULAN diminta |
| P05 | `/changelog/:version` | Detail versi, date, sections, GitHub source link | USULAN |
| A01 | `/login` | Brand, form email/NIM demo dan password, password visibility, login demo, help/docs; tidak ada autentikasi vendor | REF01; form demo USULAN |
| H01 | `/app` | Greeting, jadwal hari ini, tugas terdekat, kelas, shortcuts, berita | REF07–08, REF16; gabungan |
| N01 | shell state | Drawer open, jadwal/asisten group, collapsed desktop, account menu, search/bell | REF17, REF24–26 |
| S01 | `/app/jadwal` | Agenda hari ini, tanggal, kelas/SKS jika ada, filter, refresh, empty | REF08, REF22 |
| S02 | `/app/jadwal/semester` | Semester combobox, apply, list/table, pencarian, pagination | REF23–24 |
| S03 | `/app/kalender` | Kalender mingguan, prev/next/today, semua kelas, jenis event, agenda mobile, event detail | REF15; agenda & filter jenis USULAN |
| A02 | `/app/absensi` | Status waktu, kelas terkait jika eligible, refresh, petunjuk, hasil demo | REF27, REF26; eligible/action USULAN |
| A03 | `/app/rps` | Filter semester, tampilkan data, search, list kode/mata kuliah, unduh format RPS, pagination | REF21; detail file jika tersedia |
| A04 | `/app/kontrak-kuliah` | Filter semester searchable, tampilkan data, search/list; field tambahan tidak diklaim | REF20; tabel teramati sebagian |
| L01 | `/app/asisten-lab/absensi` | Status window kehadiran asisten, instruksi | REF19; state action USULAN |
| L02 | `/app/asisten-lab/jadwal` | Filter semester, search, kode, mata kuliah, pertemuan, legend Tidak masuk/Belum masuk/Masuk | REF18 |
| C01 | `/app/kelas` | Tabs Akademik/Umum, periode, refresh kehadiran, daftar, kelas terdaftar, add/join demo | REF05, REF16 |
| C02 | `/app/kelas/arsip` | Archived class list/empty + link kembali | REF11 |
| C03 | `/app/kelas/:id` | Course header, semester, kehadiran total/hadir/sakit/izin/alpa, detail presensi, tab Sesi/Asesmen/Peserta/Kelompok/Info; ringkasan tugas terkait | REF02, REF05, REF16; tab non-Peserta placeholder |
| C04 | `/app/kelas/:id?tab=peserta` | Daftar peserta, count, nama/NIM demo, search, ikon chat | REF02 |
| C05 | `/app/kelas/:id/presensi` | Detail sesi/status presensi demo, summary + back | REF02 menampilkan link; isi USULAN |
| T01 | `/app/tugas` | Ditugaskan/Belum Diserahkan/Selesai, semua kelas, group Tanpa batas waktu/Minggu ini/Minggu berikutnya/Nanti, lihat semua | REF13 |
| T02 | `/app/tugas/:id` | Judul, kelas, kategori/poin/tenggat, instruksi, attachment, komentar kelas, tugas saya, tambah/buat, tandai selesai, komentar pribadi | REF12 |
| O01 | `/app/lainnya` | Akademik, kelas, komunikasi, profil, bantuan, docs, changelog, versi dan keluar | REF03, REF08, REF17, REF24 |
| O02 | `/app/jelajah` | Kelas Merdeka/SPADA sebagai kategori contoh, kartu kelas, lihat lainnya | REF06; jangan klaim katalog aktif |
| O03 | `/app/obrolan` dan `/app/obrolan/:id` | Daftar percakapan/search/compose; thread dan kirim demo | REF04; thread USULAN |
| O04 | `/app/berita` dan `/app/berita/:id` | Berita kampus, kabar pendidikan, list/detail/empty | REF07; detail USULAN |
| O05 | `/app/profil` | Foto demo, nama, identitas singkat, link kelola akun | REF03, REF10 |
| O06 | `/app/akun` | Kelola akun, status koneksi layanan demo, privasi, logout | REF03, REF10; provider management USULAN |
| O07 | `/app/pengaturan` | Email/komentar/tugas/undangan/pengingat, notifikasi per kelas, toggle, preferensi accessibility | REF09–10; preferensi tambahan USULAN |
| O08 | `/app/notifikasi` | Inbox notifikasi, unread/read, filter, link ke tugas/kelas, empty | REF08 ikon bell; inbox USULAN |
| O09 | `/app/media` | Daftar media, search, tipe file, empty, preview demo | REF03 menu saja; isi USULAN |
| O10 | `/app/akademik/:module` | Shortcut MyAcademic sebagai hub dan template module: Presensi QR Code, Kartu Mahasiswa, Keuangan, KRS, KHS, Tugas Akhir, Konsultasi Dosen, Transkrip, Kemajuan Belajar, Nilai, Pengisian KRS. Shortcut terakhir `BELUM TERVERIFIKASI` | REF08 menu saja; tidak menambah transaksi atau nilai nyata |
| O11 | `/app/alat-belajar` | Toolkit AI: bantu belajar, kuis, flashcard, panduan, buat gambar, notebook kelas, literasi AI, feedback. Aksi demo/penjelasan ketersediaan | REF14; integrasi AI BELUM DIPUTUSKAN |
| O12 | `/app/bantuan` | FAQ ringkas, user guide ke docs, pertanyaan seputar platform, feedback form demo | REF03; isi USULAN |
| O13 | `/app/sosial` | Hub tautan sosial (Bootstrap Icons CDN, label dan platform), tanpa feed sosial/chat publik rekaan | USULAN: user menyebut halaman sosial media; tujuan/link belum diputuskan |
| O14 | `/app/install` | Cara install PWA per platform, status standalone, update, offline FAQ | USULAN |

Shortcut MyAcademic yang hanya teramati sebagai menu tetap hadir di O10, tetapi gunakan detail placeholder konsisten: icon, judul, deskripsi faktual, keterangan “Tampilan modul belum tersedia dalam referensi”, aksi kembali atau lihat docs. Presensi QR tidak boleh memakai scanner asli, Kartu Mahasiswa tidak memuat NIM nyata, Keuangan tidak menampilkan saldo/pembayaran palsu sebagai data aktual. Jika menampilkan progress akademik demo, beri label contoh. Kelola akun/profile/pengaturan jangan mengklaim perubahan pada vendor. Tab C03 selain peserta mempunyai state placeholder yang jelas sampai tersedia data. Tampilkan menu asisten hanya untuk fixture role asisten yang diotorisasi secara simulatif.

## 3. Konten terstruktur dan fixture

Gunakan satu sumber mock data lokal untuk konsistensi antar halaman. Jangan hardcode satu tugas di banyak screen. Rekomendasi model konseptual (tidak menetapkan schema database):

- `User`: id, displayName, role (student / student-assistant), avatarInitials, preferences, demo flag.
- `Term`: id, label, start/end (contoh). `Course`: id, code, title, termId, type, instructor (opsional), archived, learningMethod (opsional), attendance summary jika tersedia, source label.
- `ScheduleEvent`: id, courseId, date, startsAt, endsAt, room optional, kind, source, lastUpdatedAt. Jangan menggabungkan dua event hanya karena judul sama.
- `Task`: id, courseId, title, instructions, points optional, dueAt nullable, status (`assigned`, `not-submitted`, `done`), attachments, comments, privateComments, source. `overdue` diturunkan dari clock dan state; gunakan jam demo tetap agar state dapat direproduksi. Status sumber tidak disamakan secara paksa.
- `Attendance`: classId, context (student/assistant), state, openAt/closeAt bila diketahui, statusCode, recordedAt nullable. Status terbuka bukan bukti hadir; hasil demo tidak diteruskan.
- `Rps`, `Contract`: termId/courseId, display metadata hanya jika diketahui, fileRef nullable. `Release`: version, title, publishedAt, categories, markdownBody, sourceUrl nullable, prerelease, lastSyncedAt nullable.
- `Conversation`, `Message`, `Notification`, `News`, `Media`, `Preference`: mock minimal untuk aksi UI. Jangan gunakan nama peserta asli.

Fixture minimum: 1 pengguna student + 1 student-assistant, 2 semester, 5 kelas (1 archived), 2 event hari ini dan 1 keadaan hari kosong, 8 tugas berbagai state termasuk no deadline dan overdue, 4–6 peserta dummy, 2 release demo, 2 chat demo, 3 notif, 1 kondisi offline. Data contoh berlabel dan dapat di-reset; waktu demo 30 November 2026 WIB boleh digunakan hanya sebagai tanggal fixture, bukan jam aktual.

## 4. State matrix dan interaktivitas

| Screen/komponen | Normal | State tambahan yang wajib didemokan |
|---|---|---|
| Login | form siap | invalid, loading, success demo, error, session expired |
| Beranda | summary + sections | no class today, no upcoming tasks, skeleton, stale/partial source |
| Jadwal/semester/RPS/kontrak | list dengan filter | loading, no result, empty term, error retry, clear search, long text |
| Kalender | events | empty week, selected day, multi event, overlapping events, filter, event popover/sheet |
| Absensi | belum masuk waktu | eligible, submitting, success demo, expired/rejected, refresh, offline block |
| Kelas | list | filter academic/general, empty/archive, search, permission unavailable |
| Detail kelas | peserta | tabs placeholder, search no result, presence detail demo, long names |
| Tugas | assigned grouped | no due, upcoming/overdue, no submission, done, expanded/collapsed groups |
| Detail tugas | content + attachments | add/remove fixture, upload progress/failure, confirm submit/mark complete, done, private comment, forbidden/expired |
| Obrolan/notif | list | empty, compose/send mock, read/unread, offline unsent |
| Settings | toggle | saving/saved/error rollback, disabled reason, per-class expansion |
| Docs | article | search results/no result, keyboard TOC, no article/404 |
| Changelog | release list | loading, empty, filter, stale, source unavailable, retry, detail |
| Shell/PWA | responsive layout | drawer, rail, focus, install unavailable, offline, update, no auth, permission denied |

Global error copy menjelaskan tindakan yang dapat dilakukan; jangan hanya “Something went wrong”. Deep link yang tidak ditemukan memberi 404 dengan link ke parent/beranda. Loading tidak boleh memindahkan scroll mendadak. Untuk aksi yang tidak bisa dilaksanakan runtime, tampilkan modal informasi, bukan no-op. Semua toast keberhasilan menulis “(demo)” bila tidak ada backend.

## 5. Deliverable dan traceability

Sediakan screen terpisah, clickable route navigation, UI state examples dan design system. Jika hasil berupa aplikasi React, gunakan shared app/public layout, route guard demo, token CSS dan fixture store. Jika hanya visual prototype, label state dan koneksi. Sertakan matriks `Screen ID × mobile/tablet/desktop × implemented/simulated/not supported`, serta screenshot hasil uji. Gunakan WIREFRAME.md untuk hierarki, RESPONSIVE.md untuk breakpoint dan WORKFLOW.md untuk flow serta kriteria selesai.
