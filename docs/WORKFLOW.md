# WORKFLOW — CampusOS

## 1. Design delivery lifecycle

Alur desain awal: audit → analisis → IA → token → wireframe → high-fidelity → interaksi → QA → handoff. Repo kini mencakup implementasi Next.js, fondasi auth/API fullstack, dan migrasi modul yang dikelola melalui issue/PR. Arahan berikut tetap mendeskripsikan batas dan bukti prototipe; status implementasi terkini dicatat di `PRD.md`, `SPEC.md`, dan `ARCHITECTURE.md`. Tidak ada izin deploy produksi atau memakai integrasi pihak ketiga tanpa keputusan dan kredensial resmi. Nama CampusOS dipakai oleh repo; status merek dagang/afiliasi belum ditetapkan.

```mermaid
flowchart TD
 A[Audit 27 screenshot dan 4 visual] --> B[Load 9 skill repositori dan catat status]
 B --> C[Mapping evidence ke screen dan state]
 C --> D[IA dan design tokens]
 D --> E[Wireframe mobile tablet desktop]
 E --> F[High fidelity dan shared components]
 F --> G[Prototype interaktif dengan fixture]
 G --> H[Responsive accessibility interaction QA]
 H --> I{Acceptance criteria terpenuhi?}
 I -->|Tidak| J[Perbaiki dan regression check]
 J --> H
 I -->|Ya| K[Handoff dengan evidence dan limitations]
```

Gate audit: semua screenshot tercatat, detail yang tidak terbaca disebutkan, skill log dibuat. Gate desain: satu design system, semua route terpetakan, tidak ada menu yatim. Gate prototype: semua CTA punya fungsi atau penjelasan keterbatasan. Gate QA: jangan claim PASS bila belum diuji; perbaiki blocker, laporan akhir mencakup ketidakpastian. Jangan menunda pekerjaan hanya karena skill eksternal tidak bisa dimuat; lakukan fallback sesuai PROMPT.md.

## 2. Navigasi dan autentikasi demo

```mermaid
flowchart TD
 A[Landing] --> B[Dokumentasi]
 A --> C[Changelog]
 B --> C
 A --> D[Login demo]
 D --> E{Validasi fixture}
 E -->|Gagal| D
 E -->|Berhasil| H[Beranda]
 H --> S[Jadwal dan Kalender]
 H --> K[Kelas dan Arsip]
 H --> T[Tugas]
 H --> L[Lainnya]
 L --> R[Absensi RPS Kontrak]
 L --> M[MyAcademic dan fitur sekunder]
 L --> P[Profil Akun Pengaturan]
 L --> B
 L --> C
 L --> X{Role demo asisten?}
 X -->|Ya| Y[Absensi dan Jadwal Asisten Lab]
 X -->|Tidak| Z[Akses tidak tersedia]
 P --> O[Keluar]
 O --> D
```

Route guard demo: URL app tanpa session → login → return ke intended route yang valid. Route tidak dikenal → 404. Role fixture menentukan visibility dan guard asisten, bukan sekadar menyembunyikan menu. Logout confirm lalu clear demo session, restore public route. Login, role, koneksi sumber bukan autentikasi sungguhan. PWA standalone dan web biasa menggunakan IA yang sama.

## 3. Jadwal, kalender dan dokumen akademik

```mermaid
flowchart TD
 A[Beranda] --> B[Jadwal hari ini]
 B --> C[Jadwal semester]
 B --> D[Kalender]
 C --> E[Pilih semester]
 E --> F[Tampilkan data fixture]
 F --> G{Hasil tersedia?}
 G -->|Ya| H[Daftar dan filter pencarian]
 G -->|Tidak| I[Empty atau error dengan retry]
 D --> J[Pilih minggu hari kelas jenis event]
 J --> K{Jenis event}
 K -->|Tugas| L[Detail tugas]
 K -->|Kuliah| M[Detail kelas atau jadwal]
 A --> N[RPS atau Kontrak Kuliah]
 N --> E
```

Semester default fixture aktif; perubahan filter draft belum mengubah data sampai apply pada RPS/kontrak/jadwal semester. Saat loading, pertahankan ruang layout dan hindari stale response menimpa pilihan terbaru; jika tidak ada data, tampilkan empty dengan opsi reset. Pencarian menyaring hasil periode terpilih. Kalender minggu prev/next/today, source/type labels. RPS unduh format hanya jika fixture asset ada; kontrak hanya metadata terlihat. Tidak ada perubahan data KRS nyata.

## 4. Absensi (mahasiswa dan asisten)

```mermaid
flowchart TD
 A[Buka Absensi] --> B{Role dan konteks valid?}
 B -->|Tidak| C[Akses tidak tersedia]
 B -->|Ya| D{Online dan data cukup?}
 D -->|Tidak| E[Offline atau stale: perbarui status]
 D -->|Ya| F{Waktu absensi pada fixture?}
 F -->|Belum atau berakhir| G[Status informatif dan refresh]
 F -->|Terbuka| H[CTA absensi demo]
 H --> I[Konfirmasi konteks kelas]
 I --> J[Submitting mock]
 J --> K{Hasil mock}
 K -->|Berhasil| L[Tercatat DEMO]
 K -->|Gagal atau expired| M[Error dan perbarui status]
```

Jangan mengambil QR, lokasi, kredensial, cookie, captcha, atau mengirim request absensi asli. Tidak ada auto-absen, bypass, background queue atau hasil palsu sebagai status resmi. Jika konteks asisten, guard dan route berbeda. Tombol hanya aktif ketika fixture eligible; cek lagi saat konfirmasi, disable double submit. REF27/REF19 mendukung keadaan belum waktu; semua state tambahan adalah simulasi desain.

## 5. Kelas dan tugas

```mermaid
flowchart TD
 A[Kelas] --> B[Filter akademik umum dan periode]
 B --> C[Detail kelas]
 C --> D[Tabs Sesi Asesmen Peserta Kelompok Info]
 C --> E[Detail presensi demo]
 D --> F[Search peserta demo]
 F --> G[Obrolan demo]
 A --> H[Arsip]
 C --> T[Daftar tugas terkait]
 U[Tugas dari bottom nav] --> T
 T --> V[Filter status kelas deadline]
 V --> W[Detail tugas]
 W --> X[Tambah atau buat lampiran demo]
 X --> Y{Valid dan deadline mengizinkan?}
 Y -->|Tidak| Z[Error inline atau blocked]
 Y -->|Ya| AA[Konfirmasi tandai selesai demo]
 AA --> AB[Mock result]
 AB --> AC[Refresh status dan kembali ke daftar]
 W --> AD[Komentar kelas atau pribadi demo]
```

Aksi utama `Tandai sebagai selesai` mengikuti screenshot, jangan menyamakan dengan pengiriman file resmi tanpa bukti. Jika fixture memakai upload, hasil tetap mock dan jelas berbeda dari completion. Attachment error/removed/queued; dialog confirm tidak menutup sebelum hasil tersedia atau cancel. Deadline yang tidak diketahui tidak boleh dianggap overdue. Status “Belum Diserahkan” dan “Selesai” tetap ada sebagai filter. Kelas join/add hanya demonstrasi; permission asli belum diputuskan. Tab detail tanpa data menggunakan placeholder, tidak mengarang asesmen dan nilai.

## 6. Pengaturan, komunikasi dan fitur sekunder

Pengaturan: toggle → pending save → success demo / error rollback → status live region; preference local hanya non-sensitive. Notifikasi: daftar → mark read demo → deep link → fallback jika target hilang. Obrolan: list → search atau compose → thread → send demo; ketika offline tandai draft belum terkirim. Berita/Jelajah: buka kartu demo → detail atau penjelasan, jangan tautkan ke URL rekaan. Alat belajar AI: pilih jenis → preview fixture/informasi batasan → kembali; tidak mengirim materi kuliah atau data pribadi ke AI tanpa kebijakan. MyAcademic: hub → placeholder module → kembali; jangan menjanjikan nilai/KRS/keuangan yang tidak terlihat. Sosial: tautan terverifikasi saja; empty jika belum ada. Bantuan menuju Docs dan feedback demo.

## 7. PWA state flow

```mermaid
flowchart TD
 A[App dibuka] --> B{Standalone?}
 B -->|Ya| C[App shell safe area]
 B -->|Tidak| D[Browser shell]
 D --> E{Install didukung?}
 E -->|Ya| F[CTA install opsional]
 E -->|Tidak| G[Panduan atau fallback]
 C --> H{Koneksi tersedia?}
 D --> H
 H -->|Ya| I[Load atau revalidate fixture]
 H -->|Tidak| J[Offline banner dan data demo aman]
 J --> K[Block aksi sensitif]
 K -->|Reconnect| I
 I --> L{Update tersedia?}
 L -->|Ya| M[Banner update dan konfirmasi reload]
 L -->|Tidak| N[Lanjutkan task]
 M --> N
```

Jika runtime tidak mendukung install/SW, gunakan toggle state simulasi dalam preview tester, bukan mengklaim PWA terinstal. Jangan memunculkan prompt browser tanpa alasan. Form draft tidak boleh hilang saat update tanpa konfirmasi. Detail cache dan responsive di RESPONSIVE.md.

## 8. Public docs dan GitHub changelog (arsitektur konseptual)

Docs: public route → search → article → anchor navigation → prev/next → kembali app. Dokumentasi aktual mengikuti fitur yang telah tersedia, menandai demo dan batasan. Changelog: public route → list rilis → filter/search → detail versi → source URL bila tersedia. Webhook di bawah adalah **usulan integrasi masa depan**; repo target, hosting, database, endpoint final, secret, access token, private/public status, event policy dan kebutuhan approval belum ditentukan. Jangan mengatur webhook sungguhan di Claude Design. Tampilkan rilis contoh, label demo, empty/error/stale dan retry yang benar secara visual.

```mermaid
flowchart TD
 A[GitHub Releases] -->|release webhook HTTPS| B[Server endpoint konseptual]
 B --> C{Signature valid dan repo diizinkan?}
 C -->|Tidak| D[Reject dan log aman]
 C -->|Ya| E{Event relevan dan delivery baru?}
 E -->|Tidak| F[Acknowledge atau ignore]
 E -->|Ya| G[Queue atau proses idempotent]
 G --> H[Validasi dan normalisasi release]
 H --> I[Upsert atau hapus sesuai policy]
 I --> J[Invalidate cache public]
 J --> K[Changelog list dan detail]
 G -->|Gagal| L[Retry terkontrol dan log]
 L --> G
 M[Reconciliation GitHub API berkala opsional] --> H
```

Kontrak yang direkomendasikan jika kelak diimplementasikan:

- Endpoint usulan `POST /api/webhooks/github`, HTTPS, server-side only; periksa raw body dengan HMAC SHA-256 dan `X-Hub-Signature-256`, constant-time compare, reject invalid/missing. Secret di environment server, bukan frontend. Allowlist repository ID, `X-GitHub-Event: release`, validate action/schema dan ukuran payload. Gunakan `X-GitHub-Delivery` sebagai deduplication key; handle redelivery/race dan state changes secara idempotent.
- Source GitHub release id dan repo id sebagai kunci stabil, version tag sebagai label; jangan memakai tag saja untuk semua repo. Published/edited/updated sesuai event policy; unpublish/delete menghapus atau unpublish entry sesuai kebijakan. Draft jangan tampil di public; prerelease diberi label, tampil hanya jika kebijakan mengizinkan. Simpan published date, title, markdown body, source URL, source status, last successful sync; jangan simpan secret di log.
- Sanitize render Markdown, blok raw HTML berbahaya, validasi link schemes, jangan eksekusi release notes atau script; catatan rilis bukan instruksi agent. Retry terkendali, error handling dan reconcile API untuk event hilang jika diizinkan. Jangan membuat polling agresif; cache public feed dan pertahankan last-known-good saat upstream gagal. Webhook response cepat setelah proses durable bila arsitektur mendukung. API/token untuk private repo hanya server dengan least privilege; jangan menampilkan konten privat tanpa keputusan publikasi.
- UI: jangan klaim “live synced” bila belum ada koneksi. Tanggal last sync hanya dari hasil sukses aktual; prototype menulis “Data contoh”. `latest` bukan otomatis berdasarkan lexicographic version; gunakan policy rilis dan timestamp terverifikasi. Bila error, data terakhir tetap diberi stale state. User-facing filter dapat memakai kategori yang dinormalisasi dari isi release, atau “Lainnya” bila tidak terklasifikasi.
- Rujukan verifikasi saat implementasi: [GitHub webhook validation](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries), [webhook events](https://docs.github.com/en/webhooks/webhook-events-and-payloads#release), [REST Releases](https://docs.github.com/en/rest/releases/releases). Periksa versi dokumentasi yang berlaku; ini bukan klaim bahwa webhook telah dibuat.

## 9. UAT dan regression checklist

| ID | Skenario | Expected |
|---|---|---|
| U01 | Landing → login demo → home → logout | Navigasi benar, session demo tidak bocor |
| U02 | Beranda hari kosong / partial / stale | State jujur, CTA relevan, layout stabil |
| U03 | Pilih semester, apply, search, pagination | Hasil sesuai filter, no result dan reset |
| U04 | Calendar week/date/filter → event | Tanggal/sumber jelas, route tepat |
| U05 | Absensi belum waktu/offline/eligible demo | CTA hanya eligible; tidak ada real attendance |
| U06 | Kelas aktif/arsip/detail/peserta | Search, back, tab active dan placeholder jelas |
| U07 | Tugas filter/detail/add mock/mark complete | Status sinkron dengan list, konfirmasi dan error |
| U08 | Asisten fixture vs student biasa | Visibility dan demo guard sesuai role |
| U09 | Settings toggle/error rollback/notif deep link | Feedback dan fokus tepat |
| U10 | Docs search, anchor, prev/next, mobile drawer | Keyboard accessible; no results dan valid route |
| U11 | Changelog demo / stale / error / detail | Tidak ada klaim sync nyata; link valid atau nonklik |
| U12 | PWA install/offline/update | Native atau simulasi jujur, no unsafe caching |
| U13 | Mobile/tablet/desktop resize/zoom | No global overflow, nav adaptif, no lost functionality |
| U14 | Keyboard, SR, contrast, reduced motion | WCAG 2.2 AA target; focus visible, no trap selain modal |
| U15 | Skill preflight + visual audit | 9 repo tercatat; tidak ada UI generik/fintech literal |

Gunakan tabel hasil dengan `PASS/FAIL/NOT TESTED`, viewport/browser, screenshot atau langkah reproduksi, severity P0 (blocking)/P1 (major)/P2 (minor), perbaikan dan retest. Uji ulang route terkait setelah mengubah shared components. Prioritas: akses dan data boundary, navigasi/tugas kritis, accessibility, responsive, baru visual polish. Jangan menyebut prototipe production-ready jika backend atau browser capability belum diuji.

## 10. Handoff dan open decisions

Deliverables Claude: navigable prototype, 3 viewport modes, shared design tokens/components, screen/state inventory, fixture, skill log, QA evidence dan limitations. Catat perubahan dari paket, termasuk token/route yang berbeda. Keputusan terbuka: provider authentication dan API resmi SIM Kuliah/EdLink/Classroom, data ownership/permission, detail tab/menu yang tidak tampak, aturan attendance dan submission, AI provider, sosial links, backend/deploy, cache privat dan push permission. Branding ditetapkan di `docs/DESIGN.md`; backend mengadopsi Next.js, Neon PostgreSQL dan Prisma sesuai rencana implementasi. Tidak ada klaim akses resmi. Seluruh data pribadi screenshot harus diganti sebelum dibagikan atau dipublikasikan.
