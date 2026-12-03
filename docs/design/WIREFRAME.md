# WIREFRAME — CampusOS

Wireframe adalah blueprint urutan konten, bukan mockup final. Gunakan route IDs di PROTOTYPE.md. Ukuran artboard di bawah adalah contoh desain; kelas responsif yang dipakai aplikasi berasal dari Tailwind seperti dicatat di RESPONSIVE.md. Rancang mobile terlebih dahulu; tablet/desktop merekomposisi, bukan meregangkan mobile. Header/sidebars/footer bersifat shared components. Setiap kontrol punya nama dan tujuan; jangan menambahkan dekorasi yang menghalangi task utama. Implementasi navigasi aktual berada di `src/app/` dan metadata judul/breadcrumb di `src/lib/routes.ts`.

## 1. App shell

```text
MOBILE 390 px                      DESKTOP 1440 px
┌────────────────────────┐        ┌─────────────┬────────────────────────────────┐
│ Safe area              │        │ Logo / rail │ Breadcrumb / Search / Bell / Me│
│ Title        Bell / Me │        │ Beranda     ├────────────────────────────────┤
├────────────────────────┤        │ Jadwal      │ H1                contextual CTA│
│ H1 + context           │        │ Kelas       │ Filters / context              │
│ Primary content        │        │ Tugas       │ ┌────────────────┬────────────┐ │
│ Secondary content      │        │ Akademik    │ │ Main column    │ Related    │ │
│ Contextual CTA         │        │ Lainnya     │ │ primary task   │ info       │ │
│                        │        │ Docs        │ └────────────────┴────────────┘ │
├────────────────────────┤        │ Collapse    │                                │
│ Home Jadwal Kelas Tugas│        └─────────────┴────────────────────────────────┘
│       + Lainnya        │
│ Safe area              │
└────────────────────────┘
```

Mobile header: judul atau greeting, back untuk detail, search/bell/avatar menurut konteks. Bottom nav satu bar dengan lima tujuan sama lebar (diagram hanya skematis); jangan menampilkan dua bar. Lainnya adalah hub, bukan drawer seluruh aplikasi sebagai satu-satunya navigasi. Desktop sidebar: group Utama, Akademik (Absensi/Jadwal/RPS/Kontrak), Asisten Lab bersyarat, Lainnya dan Bantuan. Tablet rail/drawer; menu drawer state `N01` memperlihatkan group expanded/collapsed dan account dropdown. Pencarian global usulan mengembalikan hasil kelas, tugas, jadwal dan panduan dari fixture, bukan semua data user lain.

## 2. Public shell

### P01 — Landing

```text
[Brand] [Fitur | Cara kerja | Dokumentasi | Changelog] [Masuk]
[Eyebrow: Ruang akademik mahasiswa] [headline 2–3 baris]
[Subheadline singkat] [Buka aplikasi] [Lihat panduan]
[Product preview: satu dashboard + kalender/tugas nyata dari prototype]
[3 manfaat konkret: Jadwal, Tugas, Absensi]
[Feature walkthrough: akademik / kelas / PWA]
[Cara menggunakan: masuk → pilih semester/kelas → pantau]
[FAQ disclosure] [CTA akhir]
[Footer: brand | Docs | Changelog | Bantuan | sosial jika ada]
```

Desktop hero dua kolom teks dan preview; mobile teks lalu preview tanpa overflow. Preview boleh memakai ilustrasi perangkat, tetapi bukan UI app sebenarnya. Hindari testimonial, angka pengguna, claim resmi, fake logos. CTA utama `/login` atau `/app` jika demo session aktif; docs sebagai secondary. Navbar auto-collapse sesuai motion rules, hamburger yang keyboard accessible. Footer links berlabel dan valid, ikon sosial Bootstrap Icons CDN hanya bila link tersedia.

### P02/P03 — Documentation

```text
[Brand / Docs] [Search docs] [Changelog] [Buka aplikasi]
[Sidebar: Mulai | Navigasi | Akademik | Kelas/Tugas | PWA | Troubleshooting]
[Article: breadcrumb → title → intro → step-by-step → callout → examples]
[TOC: heading anchors] [Previous / Next]
```

Docs index: search full-width, quick start, kategori panduan, troubleshooting. Desktop 3 kolom (sidebar / article / TOC); tablet 2 kolom + TOC disclosure; mobile docs nav drawer dan TOC accordion. Artikel minimum: mulai dan masuk demo, navigasi, jadwal hari ini/semester/kalender, absensi dan batas waktu, RPS dan kontrak, asisten lab bersyarat, kelas dan arsip, tugas dan lampiran, profil/notifikasi, jelajah/obrolan/alat belajar jika tersedia, install PWA, offline/update, troubleshooting, dan batasan integrasi. Sertakan status fitur, link ke changelog, breadcrumb, judul H1, anchor stabil, previous/next. Search mock title dan body, no results state. Jangan menulis panduan fitur produksi yang belum ada.

### P04/P05 — Changelog

```text
[Changelog] [Deskripsi singkat] [GitHub source bila valid]
[Search] [Semua | Fitur | Perbaikan | Aksesibilitas | ...]
[Data demo / waktu sinkron terakhir / stale banner]
[v0.x.x] [Latest / prerelease] [Tanggal]
  Added / Changed / Fixed (sesuai isi release, tidak dipaksakan)
  [Ringkasan] [Baca detail]
[Older versions] [Load more jika data ada]
```

Desktop timeline atau list dengan metadata kiri, konten kanan; mobile satu kolom. Detail versi punya heading, tanggal, anchor kategori, markdown yang aman, previous/next dan link GitHub hanya jika diketahui. Empty: “Belum ada catatan rilis.” Error: “Catatan rilis belum dapat diperbarui” dengan retry dan data lama bila ada. Jangan menampilkan tanggal sinkron palsu. Tidak ada form admin di halaman ini.

### A01 — Login

Mobile satu card tanpa device frame: logo CampusOS, heading “Masuk ke CampusOS”, helper demo, label email/NIM contoh, password visibility, button “Masuk demo”, error inline dan link bantuan. Desktop split: panel visual akademik hijau di satu sisi, form di sisi lain; layar kecil hanya form. Screenshot REF01 memakai akun SIMPEG/KRS dan captcha; pertahankan konteks autentikasi sebagai catatan, jangan meminta kredensial nyata atau meniru captcha vendor. Jika nanti provider resmi tersedia, buat route handoff terpisah dengan persetujuan pemilik.

## 3. Main app

### H01 — Beranda

```text
[Selamat pagi, Mahasiswa Demo]       [Bell] [Avatar]
[Senin, 30 November · Semester ...]
┌─────────────────────────────────┐
│ HARI INI   Jadwal berikutnya    │
│ 10.00–11.40 · Pemrograman Dasar │
│ [Lihat jadwal]                  │
└─────────────────────────────────┘
[Absensi] [RPS] [Kontrak] [Kalender]   ← shortcut
[Tugas terdekat]         [Lihat semua]
[Task row: judul, kelas, deadline, status]
[Kelas saya]             [Lihat semua]
[Course cards]
[MyAcademic: icon menu / Lihat semua]
[Berita kampus / Kabar pendidikan]
```

Jika tidak ada kelas, hero menulis “Tidak ada kelas hari ini”, tetap ada CTA jadwal. Jangan membuat absensi eligible jika belum waktu. Desktop primary column: hero, jadwal, tugas; side column: shortcut, kelas, berita; tablet hero full kemudian dua kolom jika muat. Sesi/kelas hari ini dan tugas terdekat menjadi informasi above fold; hindari banner marketing di app.

### S01/S02 — Jadwal hari ini / semester

Shared heading, date/semester segmented atau links, filter kelas/periode. S01: hari ini, date nav usulan, timeline daftar event dengan jam jika diketahui, kode/kelas/SKS dari data yang ada; kosong → kalender/semester. S02: semester combobox searchable → Tampilkan data → search dan count → list/table → pagination. Jangan menampilkan jam/ruang/dosen bila sumber tidak menyediakan. Pada desktop tabel dengan kolom teramati, filter inline. Pada mobile kartu ringkas dengan meta; gunakan detail/disclosure untuk atribut tambahan, tidak memaksa tabel terpotong. Selected filters terlihat. Navigasi ke kalender tetap jelas.

### S03 — Kalender

```text
[Kalender] [Hari ini] [Prev] [Range] [Next]
[Semua kelas ▼] [Jenis event ▼] [Agenda / Minggu]
[Sen Sel Rab Kam Jum Sab Min]  ← mobile strip
[Agenda hari dipilih]
  [Jam | kelas/tugas | status]
[Event detail sheet]
```

Desktop weekly grid 7 kolom dengan today marker, event cards, legend kelas/tugas/sumber; agenda mode alternatif. Tablet week grid jika kolom cukup, jika tidak gunakan agenda. Mobile date strip + agenda default; week grid opsional dengan scroll lokal, bukan body. Event tugas → T02; event kelas → course/schedule sesuai data. Jangan menyamakan dua sumber sebagai satu status. Event dengan deadline 23.59 tampil jelas, no deadline masuk daftar tugas bukan event fiktif.

### A02/L01 — Absensi mahasiswa / asisten lab

[Header + konteks role] → [status panel besar: belum masuk waktu / eligible / hasil] → [kelas, waktu, status] → [CTA bila valid] → [petunjuk refresh, last sync] → [riwayat/detail hanya jika data demo tersedia]. Belum waktu: info dan “Perbarui status”, bukan tombol absen aktif; eligible demo: confirm → submitting → hasil (demo). Offline/stale/permission blocked memberi alasan, tidak mengantre tindakan absensi. L01 menggunakan layout sama tetapi heading dan fixture context berbeda. Desktop batasi panel 680–800 px, side card petunjuk jika perlu.

### A03/A04/L02 — Dokumen akademik dan jadwal asisten

[A03 RPS] semester → tampilkan data → search → kode/mata kuliah → download format RPS → pagination. Download hanya fixture file bila tersedia, jika tidak jelaskan. [A04 Kontrak] semester searchable → apply → search → daftar mata kuliah/field yang terverifikasi; rincian kontrak tidak terlihat, placeholder demo. [L02 Jadwal Asisten] semester → search → kode, mata kuliah, pertemuan → status legend dengan ikon + teks → pagination; empty copy jika tidak ada penugasan. Filter dan row component konsisten; desktop tabel, mobile cards. Jangan membuat data kontrak atau pertemuan seolah sudah terdaftar.

### C01/C02 — Kelas aktif dan arsip

[Judul Kelas + tambah/join demo] → [Akademik | Umum] → [Periode] → [refresh kehadiran + status] → [course cards: kode, judul, semester, metode, jadwal/kehadiran jika tersedia] → [Kelas diarsipkan]. Desktop 2–3 grid cards dengan min width 280, mobile list; class cards bukan kartu dekoratif kosong. Arsip menggunakan list yang sama dan empty state “Belum ada kelas yang diarsipkan”; jangan menambahkan fitur pemulihan kelas produksi tanpa bukti.

### C03/C04/C05 — Detail kelas, peserta, presensi

```text
[Back] [Judul kelas] [Menu]
[Course hero: kode, semester, dosen opsional]
[12/13 sesi · Hadir 12 · Sakit 0 · Izin 1 · Alpa 0] (demo)
[Perbarui] [Lihat detail presensi]
[Sesi | Asesmen | Peserta | Kelompok | Info]
[Tab content]
[Peserta (n) + Search nama/NIM demo]
[Avatar · Nama · ID demo · Tombol obrolan]
```

Tab bar horizontal scroll lokal dengan selected visible; keyboard arrow/tab semantics. Peserta adalah tab teramati; tab lain menggunakan placeholder berlabel “Konten tab belum tersedia dalam referensi”, atau data demo minimal yang jelas. Sesi/asesmen bisa mengarah ke tugas terkait jika fixture mendukung. C05 detail presensi: summary, list sesi, status, tanggal bila tersedia, back ke kelas. Jangan memunculkan data mahasiswa sungguhan atau tombol kirim pesan ke identitas asli. Desktop header full + tabs + content; side summary jika ruang.

### T01 — Daftar tugas

[Heading] → [Ditugaskan | Belum Diserahkan | Selesai] → [Semua kelas ▼] → [group Tanpa batas waktu, Minggu ini, Minggu berikutnya, Nanti] → [rows + jumlah] → [Lihat semua jika list dipotong]. Rows: title, kelas, due date, status text, icon. Gunakan accordion dengan count; status overdue tidak semata warna. Simpan filter saat kembali dari detail. Desktop bisa menambahkan list/detail split jika route tetap deep-linkable.

### T02 — Detail tugas

```text
[Back] [Kelas] [Menu]
[Judul tugas]
[Dosen demo · Tanggal · Kategori · Poin · Tenggat]
[Status] [Instruksi tugas]
[Lampiran: file / link / preview]
[Tambahkan komentar kelas]
[Tugas Anda · Ditugaskan]
[+ Tambah atau buat] [Daftar lampiran lokal]
[Tandai sebagai selesai / aksi mock sesuai state]
[Catatan bila terlambat atau tidak dapat menyerahkan]
[Komentar pribadi]
```

Desktop 2 kolom: instruksi/lampiran/komentar kelas kiri, panel tugas Anda dan komentar pribadi kanan. Mobile urutan seperti di atas; CTA sticky hanya jika tidak menutupi konten/keyboard/bottom nav, dan aksi pada panel tetap ada. Add/create sheet, pilih file demo, progress/failure/remove, dialog konfirmasi, hasil demo. Private comment berbeda konteks dari class comment. Deadline lewat: disabled dengan penjelasan berdasarkan fixture; aturan server BELUM DIPUTUSKAN. Jangan mengirim file sungguhan.

## 4. Secondary app

| Screen | Wireframe top → bottom dan aksi |
|---|---|
| O01 Lainnya | Profile summary → Akademik (absensi/RPS/kontrak/MyAcademic) → Asisten jika role → Jelajah/Obrolan/Berita/Alat belajar → Profil/Akun/Media/Pengaturan/Notifikasi/Sosial → Docs/Bantuan/Changelog/Install → versi demo → Keluar dengan confirm |
| O02 Jelajah | Search/heading → Kelas Merdeka (kartu, lihat semua) → SPADA (kartu) → empty/no results; kartu contoh tidak mengklaim katalog aktif; eksternal hanya jika valid |
| O03 Obrolan | Search → avatar, nama demo, preview, waktu, unread → compose; detail thread → bubble dengan timestamp → composer → send demo / offline unsent. Desktop split list/thread |
| O04 Berita | Section berita kampus → empty/daftar → kabar pendidikan → card dan baca lebih lanjut; detail judul, tanggal, body demo, back |
| O05 Profil | Avatar demo → nama/identitas contoh → ubah foto demo/kelola akun → feedback; jangan edit nama provider jika aturan tidak diketahui |
| O06 Akun | Koneksi sumber demo/status → bantuan integrasi → privasi → logout; tidak meminta password vendor |
| O07 Pengaturan | Profil link → notifikasi email → komentar (posting, mention, pribadi) → tugas/post, hasil/nilai, undangan, pengingat → per kelas expandable → preferensi motion → save status |
| O08 Notifikasi | All/unread → daftar per tanggal → mark read demo → deep link tugas/kelas → empty |
| O09 Media | Search/filter tipe → file list/preview → empty dan label demo; jangan buat upload server |
| O10 MyAcademic | Hub kategori/shortcut → masing-masing module template dengan judul, icon, status belum tersedia/detail demo yang terlihat, link kembali; shortcut tertutup tidak diberi nama fiktif |
| O11 Alat belajar | Intro → cards Bantu belajar, Kuis, Flashcard, Panduan, Buat gambar, Notebook → info/literasi AI → feedback; jika tanpa AI nyata, tampilkan mock preview atau keterangan, bukan generator palsu |
| O12 Bantuan | Quick search → FAQ accordion → tautan docs → feedback form demo → status |
| O13 Sosial | Judul → link platform resmi produk bila diberikan (Bootstrap Icons CDN) → empty bila belum ada; tanpa follower palsu atau feed rekaan |
| O14 Install | Status browser/standalone → platform instructions → install action jika didukung → offline/update/help; label simulasi bila tidak didukung |

Semua screen O* desktop menggunakan content max-width yang sesuai (list/form 720–900 px; grid bisa 1100–1280 px). Tablet adaptif; tidak menempatkan baris form sangat lebar. Gunakan overlay hanya untuk keputusan singkat, bukan untuk menyembunyikan seluruh detail halaman. Semua empty/error/loading state mengikuti PROTOTYPE.md.
