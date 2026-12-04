# DESIGN — CampusOS

Status: design system yang ditetapkan untuk CampusOS. Font, ukuran, navigasi dan motion adalah keputusan desain; warna hijau dan kuning brand diambil dari logo. Ubah hanya jika ada alasan accessibility/teknis, dokumentasikan perubahannya. Light theme adalah baseline web; Android juga mendukung dark theme.

## Brand

CampusOS menggunakan mark dan lockup di `assets/branding/`. Gunakan `logo-lockup.webp` untuk ruang luas seperti header README; gunakan `logo-mark.webp` untuk UI ringkas dan PNG 192/512 untuk ikon browser dan PWA. Berkas ICO tetap tersedia sebagai sumber, tetapi tidak dipakai di halaman agar favicon tetap ringan. Pertahankan proporsi asli dan beri ruang kosong di sekeliling logo sekurangnya selebar rumbai topi wisuda. Jangan mengubah warna, memotong, meregangkan, atau meletakkannya di atas latar yang ramai. Lockup yang tersedia ditujukan untuk permukaan terang; arsip tidak berisi lockup khusus tema gelap.

Warna yang disampling dari logo adalah hijau `#13794C` dan kuning `#F9B411`, dengan putih `#FFFFFF`. Hijau menjadi warna primer UI. Kuning menjadi aksen dan harus memakai teks gelap pada permukaan terang. Nilai ini menggantikan warna primer, sukses, fokus, dan kuning dari palet prototipe sebelumnya.

Pada Android dark theme, hijau brand memakai tint lebih terang untuk teks, indikator aktif, dan fokus; tombol berisi memakai pasangan foreground gelap. Label status memakai pasangan foreground/background per tema. Perubahan ini menjaga nuansa brand sambil memenuhi kontras teks WCAG AA.

## 1. Sintesis referensi visual

| ID / file | Observasi | Adaptasi CampusOS | Jangan disalin |
|---|---|---|---|
| V01 `image(20261130-165927).png` | Onboarding hijau gelap, headline kuat, satu panel balance fokus, quick actions, daftar transaksi, analytic donut | Panel ringkasan hari ini, CTA masuk jadwal/absensi, daftar tugas, progress presensi jika ada data | Wallet, kartu bank, jumlah saldo, donut dekoratif |
| V02 `image(20261130-165931).png` | Campus Cash: dashboard rapat namun bersih, segmented controls, kategori dengan ikon berwarna, progress, form input | Ringkasan akademik, kelas/semester filter, progress kehadiran, formulir dan list rapi, kartu shortcut | Anggaran, belanja, analitik finansial; bento seragam |
| V03 `image(20261130-165936).png` | Bankify: summary hijau, quick action berjajar, overview, list dan bottom nav | Hero jadwal, shortcut akademik, indikator status, navigation rhythm | Kartu pembayaran, gradient dominan dan grafik saldo |
| V04 `image(20261130-165942).png` | Finora: screen onboarding hingga detail, panel gelap kontras, list, filter, ilustrasi ringan, bottom nav konsisten | Konsistensi antar halaman, daftar kelas/tugas, list settings, state onboarding/empty, foto/ilustrasi akademik seperlunya | Investasi/branding finansial dan data transaksi |

Visual thesis: **ruang belajar terorganisasi**. Seperti notebook putih yang diberi penanda hijau dan kuning. Gunakan hijau gelap sebagai anchor hierarki, bukan mewarnai seluruh layar. Aksen kuning untuk due-soon, spotlight, atau detail kecil. Konten praktis lebih penting daripada dekorasi.

## 2. Token warna

| Token Tailwind (`src/app.css`) | Hex | Fungsi |
|---|---|---|
| `--color-bg` | `#F7F8F4` | Latar app, sedikit hangat |
| `--color-surface` | `#FFFFFF` | Card, form, sheet |
| `--color-subtle` | `#EEF2E9` | Group dan hover lembut |
| `--color-ink` | `#17251E` | Teks utama |
| `--color-muted` | `#526259` | Teks sekunder |
| `--color-line` | `#DFE6DD` | Separator dekoratif |
| `--color-control` | `#7A8B7D` | Batas control yang perlu kontras |
| `--color-primary` | `#13794C` | Button, active nav, link |
| `--color-primary-hover` | `#0F603D` | Hover / pressed |
| `--color-forest` | `#103C2D` | Panel fokus/brand |
| `--color-on-primary` | `#FFFFFF` | Teks pada primary/forest |
| `--color-green-soft` | `#E3F1E6` | Selected, success bg |
| `--color-yellow` | `#F9B411` | Highlight kuning, aksen |
| `--color-yellow-soft` | `#FFF3CE` | Warning/due-soon surface |
| `--color-yellow-ink` | `#694700` | Teks warning |
| `--color-success` | `#13794C` | Selesai/hadir |
| `--color-danger` | `#A62B32` | Gagal/terlambat, teks + ikon |
| `--color-danger-soft` | `#FCEBEC` | Error surface |
| `--color-info` | `#255A75` | Informasi non-brand jika perlu |
| `--color-info-soft` | `#E8F2F6` | Info surface |
| `--color-focus` | `#13794C` | Focus ring 2–3 px dengan offset |

Warna status merah/biru terbatas pada fungsi semantik, bukan palet brand. Kuning terang selalu memakai teks gelap; jangan putih di atas kuning. Di panel hijau gelap gunakan teks putih; fokus menggunakan ring putih + outline gelap bila diperlukan. Border dekoratif bukan satu-satunya tanda input. Uji tiap pasangan pada rendering aktual, termasuk placeholder, disabled state dan overlay. Target 70% neutral, 25% green (termasuk tint), 5% yellow secara kualitatif; jangan menghitung proporsi secara kaku.

## 3. Typography, rhythm dan elevation

- Font usulan: Plus Jakarta Sans (display dan UI), fallback `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Self-host jika memungkinkan, `font-display: swap`; jangan mengambil font ilegal. Angka jadwal tabular (`font-variant-numeric: tabular-nums`).
- Scale mobile: display 32/38 700; H1 26/34 700; H2 20/28 700; H3 17/24 600; body 15/23 400–500; label 14/20 600; caption 12/18 500; control 16/24 (hindari iOS auto zoom). Desktop landing display 52–60/1.1, app H1 30/38, body 15–16; docs body 16/26. Maksimum 70–80 karakter per baris untuk prosa.
- Spacing base 4: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 px. App mobile gutter 16, tablet 24, desktop 32. Card inner 16–20; list row 56–72; section gap 24–32. Jangan mengatur semuanya dengan fixed height.
- Radius: 8 px input kecil, 12 button/input, 16 card, 20 hero, 24 sheet top; pill hanya chip/segmented/indicator. Border 1 px; divider ringan. Shadow `0 2px 8px rgba(16,60,45,.06)` untuk floating card, `0 12px 32px rgba(16,60,45,.12)` untuk overlay. Surface flat sebagai default; jangan memberi bayangan semua row.
- Icon Lucide React outline 20–24 px, stroke 1.8–2, nav aktif menggunakan surface/label tebal, bukan warna saja. Ikon sosial Bootstrap Icons CDN pada link sosial yang benar-benar ada, `aria-label` jika icon-only; label fallback. Asset ilustrasi: buku, kalender, notes, pena atau classroom; sederhana, tidak meniru Google/USK brand. Foto pengguna dummy dengan consent/licensed asset atau avatar inisial.

## 4. Komponen dan varian

| Komponen | Spesifikasi utama | State/semantik |
|---|---|---|
| App header | 56–64 px, judul/breadcrumb, back, search/bell/avatar berdasarkan konteks | sticky; show on focus; heading H1 di konten jika header ringkas |
| Bottom nav | 5 tujuan, icon 22 + label 11–12, tinggi 64 + safe area | active `aria-current=page`; 44 px target; tidak memotong teks |
| Sidebar/rail | 256/72 px, group akademik/kelas/support, scroll internal native | expanded/collapsed, active, keyboard, tooltip dengan label |
| Button | primary hijau, secondary outline, tertiary text, destructive merah; min 44 tinggi | hover/pressed/focus/loading/disabled dengan alasan; `type` eksplisit |
| Summary panel | forest surface, putih, angka/label besar; CTA 1 | skeleton, empty, stale, long title wrap |
| Course card | nama/kode/semester/dosen jika ada, meta dan tugas terdekat; visual strip opsional | active/archived/empty; satu link utama, menu terpisah |
| Task row | ikon dokumen, judul, kelas, deadline, status | due soon, assigned, not submitted, done, overdue; status teks |
| Schedule card | jam kiri, mata kuliah, kode, ruang/dosen hanya jika tersedia; source chip | sekarang/berikutnya/selesai/tidak ada; konflik waktu label |
| Attendance panel | waktu/status besar, instruksi, CTA jika eligible | belum waktu, eligible, submitting, recorded demo, rejected, expired, offline |
| Calendar | day/week/month hanya jika dibuat sebagai usulan; week evidence utama; agenda toggle | selected day, today, events, empty, filters, keyboard grid atau agenda |
| Filter/chip/tabs | segmented untuk pilihan eksklusif; chip removable untuk multi-filter | selected, focus, disabled; `aria-pressed`/tabs; count opsional |
| Select/combobox | custom dengan label, search semester, listbox; mobile sheet bila panjang | loading/no results/selected; Arrow keys, Escape, Enter, typeahead, scroll into view |
| Input/form | label terlihat, placeholder contoh, helper/error; 16 px text | default/focus/error/disabled/read-only; `aria-describedby`, autocomplete sesuai |
| Tables/lists | desktop kolom header; mobile cards/definition list; pagination konsisten | search/no result/empty/error, sorting hanya jika tersedia, aria-sort |
| Alert/banner | icon + title + text + optional CTA, info/warn/success/error | persistent jika penting; role status/alert sesuai urgency |
| Dialog/sheet | title, close, body, footer CTA; 1 primary action | trap focus, Escape, inert backdrop, restore focus; no stacked dialogs |
| Toast | bottom above nav (mobile), top/bottom edge desktop; maks 1–2 | nonurgent polite; error penting tidak hanya toast; undo jika valid |
| Accordion | disclosure untuk group deadline/docs/FAQ | `aria-expanded`, header button, native keyboard |
| Attachment | type icon, nama, ukuran jika tersedia, download/open; progress | upload demo queued/fail/remove; file link nyata atau placeholder jelas |
| Settings row | label, keterangan, switch atau chevron | checked, disabled, save status; switch accessible name |
| Empty/skeleton/error | ilustrasi kecil, heading informatif, tindakan relevan | skeleton dimensi sama; `aria-busy`; tidak memalsukan data |
| Docs nav / TOC | sidebar category, search, anchor, prev/next | active heading, drawer/sheet mobile; scroll-margin |
| Release entry | version/date, category, notes, link valid, latest label | loading/empty/stale/fail; demo data label |

## 5. Microinteraction dan custom UI

- Motion tokens: instant 0ms; fast 120ms (press/focus), normal 180ms (hover, menu), layout 220ms (sidebar), overlay 240ms (drawer/sheet), entrance 280ms maksimal. Easing `cubic-bezier(.2,.8,.2,1)`; exit `ease-in`. Prefer transform/opacity. Hover hanya `@media (hover:hover)`; pressed scale maksimal .98 jika tidak mengganggu. Jangan delay input; keyboard focus selalu segera.
- Scrollbar custom: WebKit width 8 px pada desktop, thumb `#A2B0A2`, hover `#7A8B7D`, transparent track, rounded; Firefox `scrollbar-width: thin; scrollbar-color: #A2B0A2 transparent`. Mobile pakai native overlay; forced colors/OS setting dihormati. Jangan menyembunyikan scrollbar seluruhnya.
- Smooth scrolling Lenis di public dan konteks desktop yang telah diuji. Native pada PWA, dropdown dan nested scroll. `prefers-reduced-motion: reduce` mengembalikan scroll native, matikan transform dekoratif; CSS scroll-behavior auto. Untuk sidebar collapse, simpan preferensi (non-sensitive), jangan membuat konten meloncat tak terkendali; gunakan tooltip dan focus management.
- Dropdown, menu, modal, sheet dan tooltip jangan hanya muncul saat hover. Di touch, klik/tap eksplisit. Search debounce 200–300 ms untuk pencarian mock; langsung untuk filter kecil; tampilkan clear button dengan label. Semua pilihan punya feedback.
- Navbar auto-collapse hanya bila scroll > 80 px dan arah stabil (~12 px threshold), tidak saat fokus/menu terbuka, dan kembali saat scroll naik/top. Jangan menyembunyikan bottom nav inti atau action absensi. Gunakan sticky/transform agar ruang tetap stabil.

## 6. Accessibility checklist

WCAG 2.2 AA sebagai target; 4.5:1 teks biasa, 3:1 teks besar dan non-text control yang relevan. Target desain 44–48 px, gap 8 jika mungkin. Tampilkan fokus dengan outline offset, jangan `outline: none` tanpa alternatif. Gunakan landmark, h1 per halaman, h2/h3 berurutan, skip link, keyboard navigation, text alternatives, link jelas, no color-only states, live status, dialog focus trap dan restore, tab/accordion semantics, form label/errors, zoom 200%, reflow 320px. Pastikan focus tidak tertutup sticky region (scroll-padding/scroll-margin). Hormati reduced motion, forced colors dan prefers contrast bila tersedia. Jangan memakai gambar screenshot sebagai UI; buat text/controls nyata.

## 7. Copy dan konten

Gunakan bahasa Indonesia natural: “Belum masuk waktu absensi”, “Tidak ada kelas hari ini”, “Tugas belum diserahkan”, “Data terakhir diperbarui …”, “Coba lagi”, “Lihat semua tugas”. Jangan menjanjikan data real-time, nilai, kehadiran, integrasi, atau AI yang tidak teruji. Gunakan contoh fiktif seperti “Mahasiswa Demo”, “Pemrograman Dasar”, “IF101”, “Dosen Demo”, periode 2026/2027 Ganjil contoh; label demo pada fixture. Tanggal `id-ID`, zona `Asia/Jakarta`, 24 jam. Nama institusi sebagai konteks, bukan klaim afiliasi.

## 8. Komponen yang dipakai sekarang

Nilai token di atas disinkronkan dengan `src/app.css` setelah aset brand dipasang. Komponen dasar yang ada di `src/components/ui/` meliputi tombol, form field/input/password/search/combobox, segmented control, dialog/menu, card, badge, alert, empty/error/skeleton state, breadcrumb, responsive table, attachment row, accordion, avatar, dan toast. Daftar ini menjelaskan komponen yang ditemukan saat dokumentasi diperbarui; spesifikasi komponen yang belum ada tetap arahan desain, bukan klaim implementasi.

## 9. Panduan visual Flutter Android

Bagian ini melengkapi token web di atas untuk implementasi Material 3 pada `android/lib/core/theme/campus_theme.dart`. Token desain berbasis logical pixel (dp pada Android); implementasi Flutter menggunakan ukuran teks Material dan dapat berubah mengikuti skala teks sistem.

### Token dan tema

| Elemen | Light | Dark | Catatan |
|---|---|---|---|
| Latar app | `#F7F8F4` | `#101A15` | Hangat/netral, bukan putih atau hitam pekat. |
| Surface/card | `#FFFFFF` | `#17251E` | Kartu datar, radius 16dp. |
| Teks utama | `#17251E` | `#F1F5F0` | Prioritaskan keterbacaan dan pembesaran teks. |
| Teks sekunder | `#526259` | `#C1CEC4` | Informasi sekunder tetap harus terbaca. |
| Hijau brand / kontrol utama | `#13794C` | `#4EBD85` | Pada dark theme pasangan teks tombol menjadi `#063B25`. |
| Aksen kuning | `#F9B411` | `#F9B411` | Selalu gunakan foreground gelap; jangan jadikan status satu-satunya tanda. |
| Error | `#A62B32` | `#FF9B9E` | Gunakan bersama ikon/teks dan alasan yang dapat ditindaklanjuti. |
| Stroke/divider | `#DFE6DD` | `#35463B` | Jangan mengandalkan garis saja untuk membedakan field. |
| Surface subtle | `#EEF2E9` | `#203329` | Group dan indikator terpilih. |

Jaga kontras minimal WCAG AA: 4.5:1 teks biasa, 3:1 teks besar dan komponen non-teks terkait. Tema aktual memiliki widget contrast coverage. Setiap warna semantic status harus diuji sebagai pasangan foreground/background dalam kedua tema.

### Layout dan interaksi native

- Gunakan `ThemeData(useMaterial3: true)` serta system bar dan safe-area Android. Hormati edge-to-edge/inset dari OS; konten tidak tertutup status bar, keyboard atau navigation bar.
- Gutter konten 16dp pada ponsel dan 24dp bila lebar memungkinkan; spacing mengikuti kelipatan 4dp. Hindari lebar/tinggi tetap untuk konten dan dukung layar 320dp serta landscape yang relevan.
- Target sentuh minimal 48dp termasuk ikon dan aksi baris. Label aksesibilitas menjelaskan tujuan kontrol; state terpilih, unread, error dan status tugas tidak hanya dibedakan melalui warna.
- Navigasi utama memakai bottom navigation Material dengan lima tujuan inti (Beranda, Jadwal, Kelas, Tugas, Lainnya); deep links mempertahankan konteks route. Tujuan sekunder tersedia dari Lainnya.
- Pakai widget Material standar untuk field, tombol, dialog, snackbar, tabs, cards dan expandable content agar fokus, Semantics dan navigasi TalkBack mengikuti platform. Gunakan scroll native; animasi singkat dan hormati `MediaQuery.disableAnimations`.
- Indonesia adalah locale default; tanggal/waktu memakai `id_ID`, Asia/Jakarta, format 24 jam. Format server UTC dikonversi di batas tampilan, bukan disimpan sebagai waktu lokal tanpa offset.
- Semua data-driven screen merancang loading/skeleton, empty, error/retry, offline, dan stale/cache states. Tampilkan label demo pada data fiktif; jangan menambahkan badge gaya produksi pada mock records.
- Uji pada layar kecil dan besar, skala font sistem, light/dark theme, TalkBack/semantics dan kontras. Screenshot dokumentasi membantu perbandingan visual tetapi tidak menggantikan widget/aksesibilitas test.

### Aturan untuk distribusi produksi

Mode demo boleh dipakai pada pengembangan dan uji yang ditandai. Jangan mengemas fixture sebagai data akun. Jika modul belum memiliki API atau sumber resmi, tampilkan state belum tersedia dengan alasan dan bantuan terkait, atau sembunyikan aksi sesuai keputusan produk; jangan membuat affordance yang menyiratkan presensi, submit, chat, unduh, atau integrasi sudah berjalan.
