# RESPONSIVE — CampusOS

## 1. Prinsip dan breakpoint

Mobile-first PWA adalah sumber desain utama, bukan versi dashboard desktop yang diperkecil. Angka artboard dan gutter di tabel berikut adalah rekomendasi desain, bukan breakpoint yang semuanya dikonfigurasi di kode. Implementasi memakai prefix responsif Tailwind `sm`, `md`, `lg`, `xl`, dan `2xl` di komponen; repo tidak mendefinisikan ulang nilai default. Nilai minimum Tailwind v4 yang berlaku adalah 640, 768, 1024, 1280, dan 1536 px. Gunakan media/container queries dan intrinsic sizing, tidak mendeteksi device lewat user agent untuk layout.

Contoh yang terverifikasi: header publik dan app shell menyesuaikan pada `md`/`lg`; sidebar dokumentasi inline mulai `md`; kolom fokus login mulai `lg` dan ilustrasi lebar mulai `xl`. Tidak ada breakpoint khusus untuk tiap ukuran artboard di bawah ini. Peta kelas sumber dapat dicari pada `src/views/`, `src/components/`, dan `src/layouts/`.

| Mode | CSS width | Target artboard | Gutter | Navigasi dan grid |
|---|---:|---|---:|---|
| Mobile compact | 320–374 | 320×640 | 12 | Bottom nav, 1 col, shortcut 2–3 col jika label muat |
| Mobile utama | 375–767 | 390×844 / 430×932 | 16 | Bottom nav, 1 col, shortcut 4 col jika muat |
| Tablet | 768–1023 | 834×1194 / 1024×768 boundary | 24 | Rail 72 atau drawer; 1–2 col sesuai min width |
| Desktop | 1024–1439 | 1280×800 | 24–32 | Sidebar 256/72; content 1–2 col, class grid 2–3 |
| Wide desktop | ≥1440 | 1440×900 / 1920×1080 | 32–48 | Sidebar, max app content 1280–1440, grid fleksibel |

Pada breakpoint 1024 jika sidebar penuh membuat tabel terlalu sempit, default rail; pengguna dapat membuka overlay sidebar. Jangan membuat fixed layout width. CSS: `min-width:0` pada child flex/grid, `max-width:100%` media, `overflow-wrap:anywhere` pada URL/kode panjang, `minmax(0,1fr)` atau `repeat(auto-fit,minmax(min(100%,280px),1fr))`. Gunakan `clamp()` untuk heading public; body tetap terbaca. Global page overflow horizontal tidak diizinkan pada 320px; data grid yang memang dua dimensi boleh memakai scroll lokal berlabel dan alternatif agenda/cards.

## 2. App shell dan scroll architecture

- Mobile: gunakan `min-height:100dvh` dengan fallback `100vh`; top safe-area dan bottom safe-area `env(safe-area-inset-*)` bila standalone/viewport-fit cover. Jangan menduplikasi status bar OS, browser toolbar atau home indicator. Nav height 64px + safe area; padding-bottom konten minimal nav height + safe area + 16px. Header 56–64px; anchor scroll offset. Sticky CTA detail memperhitungkan nav dan safe area; jangan menumpuk dua fixed bars yang menutupi viewport.
- Tablet: portrait rail atau drawer dengan content area fleksibel. Landscape pertahankan touch target; jangan mengasumsikan mouse. Drawer modal menutup dengan Escape/backdrop/close dan mengembalikan fokus. Jangan mengubah route saat resize. Desktop: sidebar width 256, rail 72; main flex 1, header sticky, satu scroller utama. Sidebar dan TOC boleh scroll native terpisah; hindari nested scrolling tanpa kebutuhan. Sidebar menyimpan preferensi collapse lokal tanpa data sensitif. Topbar auto-hide hanya sesuai DESIGN.md; bottom nav tetap tersedia.
- Public pages: header sticky; pada desktop hero dua kolom, pada mobile stack. Footer wrap. Docs desktop sidebar 240–272, article max 760, TOC 200–240; kurangi kolom ketika ruang kurang, jangan hardcode total width. Changelog feed max 900; list mobile dengan urutan version/date/body.
- Lenis hanya pada public/desktop scroller yang telah diuji; jangan mencegat native scroll, focus, browser back restoration, fragment links, wheel/keyboard/touch pada dialog. Inisialisasi sekali, cleanup saat route/layout unmount; scroll to heading dengan offset, perbarui focus sesuai intent; disable untuk reduced motion. Mobile PWA pakai native inertia. Custom scrollbar WebKit/Firefox mengikuti DESIGN.md; OS high contrast dan forced colors dihormati. Tidak ada `overflow:hidden` global yang mematikan zoom/scroll; lock body hanya saat modal terbuka dan restore posisi.
- Virtual keyboard: input font ≥16px, layout dengan dynamic viewport, composer dan form tetap terlihat, scroll focused field into view; jangan membuat viewport bergeser saat keyboard menutup. Gunakan CSS safe area + `visualViewport` bila perlu, tanpa mengganggu zoom. Jika sticky nav/action menghalangi form, ubah menjadi inline dalam konteks keyboard.

## 3. Adaptive layout matrix

| Template | Mobile | Tablet | Desktop |
|---|---|---|---|
| Beranda | Hero → shortcut → tasks → classes → news | Hero full, dua kolom modul | Main jadwal/tasks + side shortcuts/classes; berita di bawah |
| Jadwal hari ini | Agenda list | Agenda/list dengan panel tanggal | List/table + filter inline |
| Semester/RPS/kontrak | Filter sheet/combobox + cards | Filter inline jika muat, cards atau tabel lokal | Filter bar + tabel semantic + pagination |
| Kalender | Date strip + agenda; week opsional | Week jika muat, agenda alternatif | 7-day grid + agenda toggle, detail popover |
| Absensi | Status card + CTA + petunjuk | Centered 1 col + help jika muat | Main panel + help side, max width |
| Kelas | Stacked cards | 2-col grid | 2–3 col grid, min card width 280 |
| Detail kelas | Header + scroll tabs + content | Summary + tabs full | Summary/content dengan side metadata bila berguna |
| Tugas list | Segmented + filter + accordion | List dengan filters inline | Main list/detail split opsional, deep link tetap bekerja |
| Tugas detail | Instruksi → lampiran → submission → comments | 1/2 col sesuai min width | Instruksi 2fr, submission 1fr min 320 |
| Obrolan | List → thread route | Split bila muat | Split panes, composer bottom |
| Akun/pengaturan | Stacked sections, switches | Center max width | Max 760–900, side nav opsional |
| Jelajah/berita/toolkit | List atau 2-col cards jika label muat | 2-col | 2–3 col, hindari infinite carousel |
| Landing | Hero teks lalu preview; nav drawer | Hybrid stacked/split | Hero split, preview, 2–3 col features |
| Docs | Nav drawer, TOC disclosure | Sidebar + article atau drawer | Sidebar/article/TOC bila cukup |
| Changelog | Vertical feed, filter sheet | Inline filters | Feed metadata + content, search inline |
| Login | Single form | Centered form | Split visual + form |

Setiap route di PROTOTYPE.md perlu representasi tiga mode. Jika template sama, reuse komponen; tetap screenshot/check route unik dengan kontennya. Jangan menghilangkan fungsi di mobile. Cards tidak membuang kolom penting: gunakan label/value, disclosure, atau detail; tabel desktop `caption`, `thead`, `scope`, sort announcement. Hindari hover-only tindakan. At 200% zoom, desktop reflow ke tablet/mobile layout jika ruang berkurang.

## 4. PWA behavior contract

Prototipe merepresentasikan state; implementasi nyata hanya bila runtime memungkinkan, tidak perlu backend produksi.

| State | Perilaku desain |
|---|---|
| Browser biasa | Navigasi normal, CTA install hanya jika dukungan platform terdeteksi; jangan mengganggu task |
| Android/desktop install | Gunakan prompt yang diberikan browser jika tersedia; decline tidak memunculkan prompt terus |
| iOS install | Panduan Share → Add to Home Screen sesuai bahasa browser, bukan prompt palsu; jika tidak tersedia, jelaskan |
| Standalone | Hide install CTA, hormati safe areas, back/deep links dan refresh/update |
| Offline | Banner “Anda sedang offline”, app shell, last-known demo data bila aman; tombol yang butuh koneksi disabled dengan alasan |
| Reconnect | Revalidate data dan update last sync; jangan mengklaim tindakan sukses hanya karena reconnect |
| Update tersedia | Banner/action “Muat ulang untuk memperbarui”; jangan reload paksa saat form sedang diisi |
| Session expired/logout | Kembali ke login, hapus session/draft sensitif sesuai kebijakan, jangan menampilkan data user sebelumnya |
| No storage/unsupported | Native web fallback; status simulasi jika tidak bisa didemokan |

Implementation guidance jika React runtime mendukung: manifest name/short_name, start_url/scope sesuai route publik/app, `display: standalone`, theme/background color, icons 192/512 dan maskable sesuai aset, service worker versioned. Cache static assets/app shell public, fallback offline; data privat default network-only atau desain caching khusus setelah izin dan security review. Jangan cache auth/token/credentials atau respon user lain. Jangan mengantre absensi atau pengiriman tugas otomatis saat offline tanpa policy; mock draft yang belum dikirim harus jelas dan bisa dibuang. Push notification hanya setelah explicit consent dan integrasi nyata; jangan minta izin browser saat landing pertama. Lighthouse bukan bukti tunggal installability atau accessibility. Jika browser tidak mendukung, label demo dan berikan desain fallback.

## 5. QA matrix

- Viewports: 320×640, 375×667, 390×844, 430×932, 768×1024, 834×1194, 1024×768, 1280×800, 1440×900, 1920×1080. Uji portrait dan landscape, resize tanpa reload, keyboard virtual, long titles, text scaling dan content overflow.
- Input modes: touch, mouse, keyboard only, screen reader smoke test, reduced motion, forced colors bila tersedia. Zoom 200% dan reflow 320 CSS px; tidak ada kehilangan fungsi/teks.
- Browsers target usulan: Chrome/Edge desktop, Safari iOS/PWA, Chrome Android, Firefox desktop. Jika tidak bisa menguji perangkat nyata, tulis `NOT TESTED`, bukan PASS.
- Critical route checks: login, home, absensi blocked/eligible demo, calendar, semester combobox, classes/participants, task upload mock, docs TOC, changelog fallback, settings toggles, drawer/rail. Header/bottom nav tidak menutupi focus, dialogs trap/restore, native scrolling berfungsi saat Lenis disabled.
- Performance target usulan bila runnable: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 pada kondisi representatif; ukur, jangan klaim tanpa data. Lazy-load noncritical visual, font minimal, no excessive blur/reflow, avoid animation of large grids. Gunakan screenshot/performance report untuk bukti.
