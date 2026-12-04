# Audit: references, evidence map, skill log

This covers WORKFLOW stage 1 (audit) and stage 2 (skill preflight). The prototype UI never shows the references' personal data (real classmates' names and NIMs, a student's name on the SIM Kuliah header). Every person in the UI is fictional (`src/lib/fixtures.ts`).

## 1. Page references (27/27)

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

## 2. Visual references (V01–V04)

The fintech references were adapted only for hierarchy:
- forest summary panel;
- quick actions;
- list rhythm;
- consistent bottom nav.

Not taken: wallets, balances, cards, donut charts and spending trends. The financial metaphors became schedule, attendance and tasks.

## 3. Skill log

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

## 4. Pemeriksaan repo (4 Desember 2026)

Route aplikasi didefinisikan oleh `src/app/` dan metadata judul/parent ada di `src/lib/routes.ts`. Landing, dokumentasi, changelog, bantuan, dan instalasi bersifat statis atau membaca konten lokal/browser; consent OAuth tetap ditangani Better Auth. Shell app memakai `RequireAuth`, sedangkan route asisten memakai `RequireAssistant` sebagai guard UI. Keduanya bukan pengganti otorisasi server.

Mode demo tetap menggunakan fixture yang diberi label. Dalam server mode, profil, tugas, jadwal, kelas, katalog modul, inbox, dan preferensi notifikasi memakai endpoint `/api/v1` dengan pemeriksaan sesi/scope, role, dan owner di server. Android meminta scope API yang sesuai termasuk `academic:read`. Preferensi tampilan tetap lokal. Berita, obrolan, media, Jelajah, RPS, kontrak kuliah, sosial, serta jadwal/presensi asisten tidak menampilkan fixture sebagai data akun server; halaman yang belum punya API menampilkan batasnya atau state kosong yang aman. Alat belajar dan bantuan tetap pratinjau lokal berlabel, tanpa integrasi atau pengiriman pesan. Halaman instalasi membaca status browser; simulasi pemasangan dan cek pembaruan hanya ada di mode demo. Service worker hanya menyimpan app shell/aset statis, bukan respons API atau data akun. API assignment asisten masih dilacak oleh #83 dan API presensi oleh #28; gap berita, RPS, kontrak, obrolan, media, dan Jelajah tercatat pada SPEC serta issue terkait. Detail kontrak API tersedia di `docs/openapi.yaml`; status fitur dan batas kebijakan ada di `docs/SPEC.md`.
