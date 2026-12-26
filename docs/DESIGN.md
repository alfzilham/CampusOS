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


## Appendix: reference audit (historical)

_Merged from the former DESIGN.md. It documents the prototype-era visual references; the in-app UI no longer uses fixtures._

This covers WORKFLOW stage 1 (audit) and stage 2 (skill preflight). The prototype UI never shows the references' personal data (real classmates' names and NIMs, a student's name on the SIM Kuliah header). Every person in the UI is fictional (`src/lib/fixtures.ts`).

### 1. Page references (27/27)

**Labels used below:**
- **OBSERVED** (`TERAMATI`): seen in the screenshot.
- **PROPOSED** (`USULAN`): designed by us.
- **UNDECIDED** (`BELUM DIPUTUSKAN`): needs an integration or policy decision.

| ID | Source | Observed | Prototype route / state | Notes |
|---|---|---|---|---|
| REF01 | SIM | Login (SIMPEG/KRS user and password, captcha) | `/login` (A01) | Demo form only: no captcha, no vendor credentials. A real provider is UNDECIDED. |
| REF02 | EdLink | Class detail, attendance summary, tabs, participant search | `/app/kelas/:id`, `?tab=peserta` (C03/C04) | Participant names are fictional. Tabs other than Peserta are placeholders. |
| REF03 | EdLink | "Lainnya" menu: profile, media, account, user guide, settings, FAQ, log out, version | `/app/lainnya` (O01), O05–O09, `/docs` | |
| REF04 | EdLink | Chat list, search, start chat | `/app/obrolan` (O03) | Thread view is PROPOSED. |
| REF05 | EdLink | Classes: Akademik/Umum, period, attendance refresh | `/app/kelas` (C01) | |
| REF06 | EdLink | Explore: Kelas Merdeka, SPADA | `/app/jelajah` (O02) | Example catalogue, not active. |
| REF07 | EdLink | Campus news (empty), EdLink news carousel | `/app/berita` (O04), Beranda news card | Carousel replaced by a list (no infinite carousel, RESPONSIVE §3). |
| REF08 | EdLink | Home: today's schedule (empty), MyAcademic shortcuts, bell | `/app` (H01), `/app/akademik` (O10) | |
| REF09 | Classroom | Notification settings toggles, per-class notifications | `/app/pengaturan` (O07) | |
| REF10 | Classroom | Profile settings, photo, account, email notifications | `/app/profil`, `/app/akun`, `/app/pengaturan` | |
| REF11 | Classroom | Archived classes: empty | `/app/kelas/arsip` (C02) | |
| REF12 | Classroom | Assignment detail: instructions, points, due date, comments, attachments, add/create, mark as done, private comment | `/app/tugas/:id` (T02) | Submission rules are UNDECIDED. |
| REF13 | Classroom | To-do: Ditugaskan / Belum diserahkan / Selesai, class filter, deadline groups | `/app/tugas` (T01) | |
| REF14 | Classroom | Gemini tools list | `/app/alat-belajar` (O11) | Static previews only. No AI runs. |
| REF15 | Classroom | Desktop week calendar | `/app/kalender` (S03) | Agenda and type filter are PROPOSED. |
| REF16 | Classroom | Home: due soon, tools, classes | `/app` (H01), `/app/kelas` | |
| REF17 | Classroom | Drawer navigation | Sidebar, rail and drawer (N01) | |
| REF18 | SIM | Lab assistant schedule table, status legend | `/app/asisten-lab/jadwal` (L02) | |
| REF19 | SIM | Lab assistant attendance: not yet time | `/app/asisten-lab/absensi` (L01) | Action states are PROPOSED. |
| REF20 | SIM | Kontrak Kuliah: semester filter, top of table | `/app/kontrak-kuliah` (A04) | Contract details are not claimed. |
| REF21 | SIM | RPS list, download RPS format, pagination | `/app/rps` (A03) | |
| REF22 | SIM | Today's schedule table | `/app/jadwal` (S01) | |
| REF23 | SIM | Semester schedule: filter, list, search | `/app/jadwal/semester` (S02) | |
| REF24 | SIM | Drawer with Jadwal expanded | Sidebar groups (N01) | |
| REF25 | SIM | Drawer collapsed groups | Sidebar groups (N01) | |
| REF26 | SIM | Expanded header: time, role, profile dropdown | App header + account menu (N01) | The real name in the reference is not reproduced. |
| REF27 | SIM | Attendance: not yet time, refresh hint | `/app/absensi` (A02) | Eligible and other states are PROPOSED. |

**Unverifiable detail:**
- the body of the kontrak kuliah table;
- the content of the EdLink Sesi, Asesmen, Kelompok and Info tabs;
- the MyAcademic modules beyond their menu labels;
- assistant attendance actions.

These are shown as labelled placeholders.

### 2. Visual references (V01–V04)

The fintech references were adapted only for hierarchy:
- forest summary panel;
- quick actions;
- list rhythm;
- consistent bottom nav.

Not taken: wallets, balances, cards, donut charts and spending trends. The financial metaphors became schedule, attendance and tasks.

### 3. Skill log

All nine SKILL.md files were fetched from `main` on 1 December 2026. Their contents were used as guidance only. No scripts, hooks or install commands were run.

| Repo / path | Status | Applied as |
|---|---|---|
| heydamir/unslop · skills/unslop/SKILL.md | LOADED | 4px rhythm, one accent, hairline borders, tabular figures, no gradient text or glows, sentence case |
| awesome-skills/mobile-app-design · SKILL.md | LOADED | 44px targets with 8px gaps, ≥4.5:1 contrast, skeletons for slow loads, 3–5 tab bottom nav. Its "glass" trend section was ignored (conflicts with the brief). |
| ceorkm/mobile-app-ui-design · SKILL.md | LOADED | Primary actions in the thumb zone, explicit empty, loading, error and success states, tappable choices. Its glow and bounce advice was ignored. |
| curiositech/some_claude_skills · .claude/skills/pwa-expert/SKILL.md | LOADED | Manifest with 192/512 and maskable icons, standalone display, offline banner, cache strategy table. Its silent skipWaiting was **not** used: the user confirms the update. |
| jwynia/agent-skills · …/pwa-development/SKILL.md | LOADED | Shell-only precache, versioned cache cleanup, user-controlled updates, iOS meta tags |
| anthropics/skills · skills/frontend-design/SKILL.md | LOADED | One deliberate type family, no decorative eyebrows, restrained motion, plain-verb CTAs |
| nextlevelbuilder/ui-ux-pro-max-skill · …/ui-ux-pro-max/SKILL.md | LOADED | Priority order (a11y > touch > performance > style), no zoom lock, visible labels, no width/height animation |
| Leonxlnx/taste-skill · skills/taste-skill/SKILL.md | LOADED | Real product UI in the landing preview, skip link first, focus never under the sticky header. Its Stop-hook command was not run. |
| miqdadbadjuber/Anti-Slop · skills/antislop (+ ui, layoutmobile, copywriting, pixel) | LOADED (core truncated after ~40k chars) | No invented numbers or names, every control has behaviour, empty/loading/error on every data view, no em dashes in copy, bottom nav reserves space. antislop-pixel was not used (it's a cloning workflow). |

**Conflicts, resolved in favour of the brief:**
- Some skills suggest glassmorphism, glow or bounce. The brief forbids these.
- unslop prefers weights of 400/500 only. DESIGN.md asks for 700 headings, which we kept.

### 4. Pemeriksaan repo (4 Desember 2026)

Route aplikasi didefinisikan oleh `src/app/` dan metadata judul/parent ada di `src/lib/routes.ts`. Landing, dokumentasi, changelog, bantuan, dan instalasi bersifat statis atau membaca konten lokal/browser; consent OAuth tetap ditangani Better Auth. Shell app memakai `RequireAuth`, sedangkan route asisten memakai `RequireAssistant` sebagai guard UI. Keduanya bukan pengganti otorisasi server.

Mode demo tetap menggunakan fixture yang diberi label. Dalam server mode, profil, tugas, jadwal, kelas, katalog modul, inbox, dan preferensi notifikasi memakai endpoint `/api/v1` dengan pemeriksaan sesi/scope, role, dan owner di server. Android meminta scope API yang sesuai termasuk `academic:read`. Preferensi tampilan tetap lokal. Berita, obrolan, media, Jelajah, RPS, kontrak kuliah, sosial, serta jadwal/presensi asisten tidak menampilkan fixture sebagai data akun server; halaman yang belum punya API menampilkan batasnya atau state kosong yang aman. Alat belajar dan bantuan tetap pratinjau lokal berlabel, tanpa integrasi atau pengiriman pesan. Halaman instalasi membaca status browser; simulasi pemasangan dan cek pembaruan hanya ada di mode demo. Service worker hanya menyimpan app shell/aset statis, bukan respons API atau data akun. API assignment asisten masih dilacak oleh #83 dan API presensi oleh #28; gap berita, RPS, kontrak, obrolan, media, dan Jelajah tercatat pada SPEC serta issue terkait. Detail kontrak API tersedia di `docs/openapi.yaml`; status fitur dan batas kebijakan ada di `docs/SPEC.md`.


## Appendix: prototype specification (historical)

_Merged from the former docs/design/the prototype appendix of this file._

### 1. Scope dan provenance

Layar dan perilaku di dokumen ini berasal dari prototipe interaktif frontend untuk mahasiswa, bukan LMS atau SIM kampus. `TERAMATI` berarti isi terlihat di screenshot; `USULAN` berarti layout, route, atau perilaku yang dirancang; `BELUM DIPUTUSKAN` berarti backend, API, integrasi, permission atau detail layar belum punya bukti. Route CampusOS yang terdaftar pada `src/app/` dan `src/lib/routes.ts` adalah route web aktual; semuanya berbeda dari URL asli layanan eksternal. Backend dan API `/api/v1` direncanakan di issue terpisah. Jangan menyalin informasi pribadi, nama, NIM, email, foto, tautan tugas asli, atau captcha dari screenshot. Gunakan fixture sintetis.

#### Inventaris screenshot (27/27)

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

### 2. Sitemap dan route registry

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

### 3. Konten terstruktur dan fixture

Gunakan satu sumber mock data lokal untuk konsistensi antar halaman. Jangan hardcode satu tugas di banyak screen. Rekomendasi model konseptual (tidak menetapkan schema database):

- `User`: id, displayName, role (student / student-assistant), avatarInitials, preferences, demo flag.
- `Term`: id, label, start/end (contoh). `Course`: id, code, title, termId, type, instructor (opsional), archived, learningMethod (opsional), attendance summary jika tersedia, source label.
- `ScheduleEvent`: id, courseId, date, startsAt, endsAt, room optional, kind, source, lastUpdatedAt. Jangan menggabungkan dua event hanya karena judul sama.
- `Task`: id, courseId, title, instructions, points optional, dueAt nullable, status (`assigned`, `not-submitted`, `done`), attachments, comments, privateComments, source. `overdue` diturunkan dari clock dan state; gunakan jam demo tetap agar state dapat direproduksi. Status sumber tidak disamakan secara paksa.
- `Attendance`: classId, context (student/assistant), state, openAt/closeAt bila diketahui, statusCode, recordedAt nullable. Status terbuka bukan bukti hadir; hasil demo tidak diteruskan.
- `Rps`, `Contract`: termId/courseId, display metadata hanya jika diketahui, fileRef nullable. `Release`: version, title, publishedAt, categories, markdownBody, sourceUrl nullable, prerelease, lastSyncedAt nullable.
- `Conversation`, `Message`, `Notification`, `News`, `Media`, `Preference`: mock minimal untuk aksi UI. Jangan gunakan nama peserta asli.

Fixture minimum: 1 pengguna student + 1 student-assistant, 2 semester, 5 kelas (1 archived), 2 event hari ini dan 1 keadaan hari kosong, 8 tugas berbagai state termasuk no deadline dan overdue, 4–6 peserta dummy, 2 release demo, 2 chat demo, 3 notif, 1 kondisi offline. Data contoh berlabel dan dapat di-reset; waktu demo 30 November 2026 WIB boleh digunakan hanya sebagai tanggal fixture, bukan jam aktual.

### 4. State matrix dan interaktivitas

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

### 5. Deliverable dan traceability

Sediakan screen terpisah, clickable route navigation, UI state examples dan design system. Jika hasil berupa aplikasi React, gunakan shared app/public layout, route guard demo, token CSS dan fixture store. Jika hanya visual prototype, label state dan koneksi. Sertakan matriks `Screen ID × mobile/tablet/desktop × implemented/simulated/not supported`, serta screenshot hasil uji. Gunakan the wireframe appendix of this file untuk hierarki, the responsive appendix of this file untuk breakpoint dan WORKFLOW.md untuk flow serta kriteria selesai.


## Appendix: responsive rules (historical)

_Merged from the former docs/design/the responsive appendix of this file._

### 1. Prinsip dan breakpoint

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

### 2. App shell dan scroll architecture

- Mobile: gunakan `min-height:100dvh` dengan fallback `100vh`; top safe-area dan bottom safe-area `env(safe-area-inset-*)` bila standalone/viewport-fit cover. Jangan menduplikasi status bar OS, browser toolbar atau home indicator. Nav height 64px + safe area; padding-bottom konten minimal nav height + safe area + 16px. Header 56–64px; anchor scroll offset. Sticky CTA detail memperhitungkan nav dan safe area; jangan menumpuk dua fixed bars yang menutupi viewport.
- Tablet: portrait rail atau drawer dengan content area fleksibel. Landscape pertahankan touch target; jangan mengasumsikan mouse. Drawer modal menutup dengan Escape/backdrop/close dan mengembalikan fokus. Jangan mengubah route saat resize. Desktop: sidebar width 256, rail 72; main flex 1, header sticky, satu scroller utama. Sidebar dan TOC boleh scroll native terpisah; hindari nested scrolling tanpa kebutuhan. Sidebar menyimpan preferensi collapse lokal tanpa data sensitif. Topbar auto-hide hanya sesuai DESIGN.md; bottom nav tetap tersedia.
- Public pages: header sticky; pada desktop hero dua kolom, pada mobile stack. Footer wrap. Docs desktop sidebar 240–272, article max 760, TOC 200–240; kurangi kolom ketika ruang kurang, jangan hardcode total width. Changelog feed max 900; list mobile dengan urutan version/date/body.
- Lenis hanya pada public/desktop scroller yang telah diuji; jangan mencegat native scroll, focus, browser back restoration, fragment links, wheel/keyboard/touch pada dialog. Inisialisasi sekali, cleanup saat route/layout unmount; scroll to heading dengan offset, perbarui focus sesuai intent; disable untuk reduced motion. Mobile PWA pakai native inertia. Custom scrollbar WebKit/Firefox mengikuti DESIGN.md; OS high contrast dan forced colors dihormati. Tidak ada `overflow:hidden` global yang mematikan zoom/scroll; lock body hanya saat modal terbuka dan restore posisi.
- Virtual keyboard: input font ≥16px, layout dengan dynamic viewport, composer dan form tetap terlihat, scroll focused field into view; jangan membuat viewport bergeser saat keyboard menutup. Gunakan CSS safe area + `visualViewport` bila perlu, tanpa mengganggu zoom. Jika sticky nav/action menghalangi form, ubah menjadi inline dalam konteks keyboard.

### 3. Adaptive layout matrix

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

Setiap route di the prototype appendix of this file perlu representasi tiga mode. Jika template sama, reuse komponen; tetap screenshot/check route unik dengan kontennya. Jangan menghilangkan fungsi di mobile. Cards tidak membuang kolom penting: gunakan label/value, disclosure, atau detail; tabel desktop `caption`, `thead`, `scope`, sort announcement. Hindari hover-only tindakan. At 200% zoom, desktop reflow ke tablet/mobile layout jika ruang berkurang.

### 4. PWA behavior contract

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

### 5. QA matrix

- Viewports: 320×640, 375×667, 390×844, 430×932, 768×1024, 834×1194, 1024×768, 1280×800, 1440×900, 1920×1080. Uji portrait dan landscape, resize tanpa reload, keyboard virtual, long titles, text scaling dan content overflow.
- Input modes: touch, mouse, keyboard only, screen reader smoke test, reduced motion, forced colors bila tersedia. Zoom 200% dan reflow 320 CSS px; tidak ada kehilangan fungsi/teks.
- Browsers target usulan: Chrome/Edge desktop, Safari iOS/PWA, Chrome Android, Firefox desktop. Jika tidak bisa menguji perangkat nyata, tulis `NOT TESTED`, bukan PASS.
- Critical route checks: login, home, absensi blocked/eligible demo, calendar, semester combobox, classes/participants, task upload mock, docs TOC, changelog fallback, settings toggles, drawer/rail. Header/bottom nav tidak menutupi focus, dialogs trap/restore, native scrolling berfungsi saat Lenis disabled.
- Performance target usulan bila runnable: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 pada kondisi representatif; ukur, jangan klaim tanpa data. Lazy-load noncritical visual, font minimal, no excessive blur/reflow, avoid animation of large grids. Gunakan screenshot/performance report untuk bukti.


## Appendix: wireframes (historical)

_Merged from the former docs/design/the wireframe appendix of this file._

Wireframe adalah blueprint urutan konten, bukan mockup final. Gunakan route IDs di the prototype appendix of this file. Ukuran artboard di bawah adalah contoh desain; kelas responsif yang dipakai aplikasi berasal dari Tailwind seperti dicatat di the responsive appendix of this file. Rancang mobile terlebih dahulu; tablet/desktop merekomposisi, bukan meregangkan mobile. Header/sidebars/footer bersifat shared components. Setiap kontrol punya nama dan tujuan; jangan menambahkan dekorasi yang menghalangi task utama. Implementasi navigasi aktual berada di `src/app/` dan metadata judul/breadcrumb di `src/lib/routes.ts`.

### 1. App shell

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

### 2. Public shell

#### P01 — Landing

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

#### P02/P03 — Documentation

```text
[Brand / Docs] [Search docs] [Changelog] [Buka aplikasi]
[Sidebar: Mulai | Navigasi | Akademik | Kelas/Tugas | PWA | Troubleshooting]
[Article: breadcrumb → title → intro → step-by-step → callout → examples]
[TOC: heading anchors] [Previous / Next]
```

Docs index: search full-width, quick start, kategori panduan, troubleshooting. Desktop 3 kolom (sidebar / article / TOC); tablet 2 kolom + TOC disclosure; mobile docs nav drawer dan TOC accordion. Artikel minimum: mulai dan masuk demo, navigasi, jadwal hari ini/semester/kalender, absensi dan batas waktu, RPS dan kontrak, asisten lab bersyarat, kelas dan arsip, tugas dan lampiran, profil/notifikasi, jelajah/obrolan/alat belajar jika tersedia, install PWA, offline/update, troubleshooting, dan batasan integrasi. Sertakan status fitur, link ke changelog, breadcrumb, judul H1, anchor stabil, previous/next. Search mock title dan body, no results state. Jangan menulis panduan fitur produksi yang belum ada.

#### P04/P05 — Changelog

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

#### A01 — Login

Mobile satu card tanpa device frame: logo CampusOS, heading “Masuk ke CampusOS”, helper demo, label email/NIM contoh, password visibility, button “Masuk demo”, error inline dan link bantuan. Desktop split: panel visual akademik hijau di satu sisi, form di sisi lain; layar kecil hanya form. Screenshot REF01 memakai akun SIMPEG/KRS dan captcha; pertahankan konteks autentikasi sebagai catatan, jangan meminta kredensial nyata atau meniru captcha vendor. Jika nanti provider resmi tersedia, buat route handoff terpisah dengan persetujuan pemilik.

### 3. Main app

#### H01 — Beranda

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

#### S01/S02 — Jadwal hari ini / semester

Shared heading, date/semester segmented atau links, filter kelas/periode. S01: hari ini, date nav usulan, timeline daftar event dengan jam jika diketahui, kode/kelas/SKS dari data yang ada; kosong → kalender/semester. S02: semester combobox searchable → Tampilkan data → search dan count → list/table → pagination. Jangan menampilkan jam/ruang/dosen bila sumber tidak menyediakan. Pada desktop tabel dengan kolom teramati, filter inline. Pada mobile kartu ringkas dengan meta; gunakan detail/disclosure untuk atribut tambahan, tidak memaksa tabel terpotong. Selected filters terlihat. Navigasi ke kalender tetap jelas.

#### S03 — Kalender

```text
[Kalender] [Hari ini] [Prev] [Range] [Next]
[Semua kelas ▼] [Jenis event ▼] [Agenda / Minggu]
[Sen Sel Rab Kam Jum Sab Min]  ← mobile strip
[Agenda hari dipilih]
  [Jam | kelas/tugas | status]
[Event detail sheet]
```

Desktop weekly grid 7 kolom dengan today marker, event cards, legend kelas/tugas/sumber; agenda mode alternatif. Tablet week grid jika kolom cukup, jika tidak gunakan agenda. Mobile date strip + agenda default; week grid opsional dengan scroll lokal, bukan body. Event tugas → T02; event kelas → course/schedule sesuai data. Jangan menyamakan dua sumber sebagai satu status. Event dengan deadline 23.59 tampil jelas, no deadline masuk daftar tugas bukan event fiktif.

#### A02/L01 — Absensi mahasiswa / asisten lab

[Header + konteks role] → [status panel besar: belum masuk waktu / eligible / hasil] → [kelas, waktu, status] → [CTA bila valid] → [petunjuk refresh, last sync] → [riwayat/detail hanya jika data demo tersedia]. Belum waktu: info dan “Perbarui status”, bukan tombol absen aktif; eligible demo: confirm → submitting → hasil (demo). Offline/stale/permission blocked memberi alasan, tidak mengantre tindakan absensi. L01 menggunakan layout sama tetapi heading dan fixture context berbeda. Desktop batasi panel 680–800 px, side card petunjuk jika perlu.

#### A03/A04/L02 — Dokumen akademik dan jadwal asisten

[A03 RPS] semester → tampilkan data → search → kode/mata kuliah → download format RPS → pagination. Download hanya fixture file bila tersedia, jika tidak jelaskan. [A04 Kontrak] semester searchable → apply → search → daftar mata kuliah/field yang terverifikasi; rincian kontrak tidak terlihat, placeholder demo. [L02 Jadwal Asisten] semester → search → kode, mata kuliah, pertemuan → status legend dengan ikon + teks → pagination; empty copy jika tidak ada penugasan. Filter dan row component konsisten; desktop tabel, mobile cards. Jangan membuat data kontrak atau pertemuan seolah sudah terdaftar.

#### C01/C02 — Kelas aktif dan arsip

[Judul Kelas + tambah/join demo] → [Akademik | Umum] → [Periode] → [refresh kehadiran + status] → [course cards: kode, judul, semester, metode, jadwal/kehadiran jika tersedia] → [Kelas diarsipkan]. Desktop 2–3 grid cards dengan min width 280, mobile list; class cards bukan kartu dekoratif kosong. Arsip menggunakan list yang sama dan empty state “Belum ada kelas yang diarsipkan”; jangan menambahkan fitur pemulihan kelas produksi tanpa bukti.

#### C03/C04/C05 — Detail kelas, peserta, presensi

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

#### T01 — Daftar tugas

[Heading] → [Ditugaskan | Belum Diserahkan | Selesai] → [Semua kelas ▼] → [group Tanpa batas waktu, Minggu ini, Minggu berikutnya, Nanti] → [rows + jumlah] → [Lihat semua jika list dipotong]. Rows: title, kelas, due date, status text, icon. Gunakan accordion dengan count; status overdue tidak semata warna. Simpan filter saat kembali dari detail. Desktop bisa menambahkan list/detail split jika route tetap deep-linkable.

#### T02 — Detail tugas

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

### 4. Secondary app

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

Semua screen O* desktop menggunakan content max-width yang sesuai (list/form 720–900 px; grid bisa 1100–1280 px). Tablet adaptif; tidak menempatkan baris form sangat lebar. Gunakan overlay hanya untuk keputusan singkat, bukan untuk menyembunyikan seluruh detail halaman. Semua empty/error/loading state mengikuti the prototype appendix of this file.
