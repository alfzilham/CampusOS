# PRD — CampusOS

Status: rancangan produk untuk prototipe dan urutan migrasi. Fakta UI diambil dari `src/app/`, `src/lib/routes.ts`, `src/lib/fixtures.ts`, dan panduan in-app. Detail yang belum dibuktikan tetap TBD.

## Masalah dan pengguna

Mahasiswa membutuhkan satu tempat untuk melihat jadwal, kelas, tenggat, dan informasi akademik. Antarmuka sumber yang berbeda menjadi referensi visual bagi prototipe; bukti screenshot tidak membuktikan akses API atau izin integrasi.

Peran yang ditampilkan:

- **Mahasiswa**: melihat jadwal, kelas, tugas, absensi, materi, dan preferensi miliknya.
- **Asisten lab**: seluruh kebutuhan mahasiswa yang relevan ditambah jadwal dan absensi tugas asisten lab.

Mode demo tetap menyediakan kedua peran dengan fixture. Fondasi server kini mendukung akun terprovisi, role dari database, sesi web, OAuth native, profil, API baca tugas, serta API term/kuliah/event jadwal dengan batas kepemilikan. Sebagian besar layar dan modul masih memakai fixture; tidak ada integrasi kampus atau tindakan akademik resmi.

## Tujuan

- Menyatukan modul akademik yang ditampilkan dalam route web.
- Menyediakan satu kontrak REST versi `/api/v1` yang dapat dipakai web dan aplikasi Flutter terpisah.
- Menjaga batas kepemilikan data dan izin peran pada server.
- Memigrasikan fitur per modul tanpa memutus mode demo.

## Bukan tujuan

- Meniru atau mengumpulkan kredensial vendor, melewati captcha, atau mengakses sistem kampus tanpa API/izin resmi.
- Mengirim absensi, tugas, nilai, KRS, transaksi keuangan, atau data lain sebagai aksi resmi sebelum integrasi disetujui.
- Mengirim materi atau data mahasiswa ke penyedia AI.
- Mengganti aplikasi Flutter milik Mobile Agent; web API adalah kontrak lintas-klien.

## Cakupan modul dan prioritas

| Prioritas | Modul/route | Sasaran produk |
|---|---|---|
| MVP 0 | Login dan tugas: `/login`, `/app/tugas`, `/app/tugas/:id` | Fondasi sesi web/OAuth dan API baca detail/daftar dengan validasi serta ownership tersedia. UI tugas, penulisan, komentar, dan lampiran masih demo. |
| MVP 1 | Profil: `/app/profil`, `/app/akun` | Identitas dan pengaturan akun milik pengguna; kolom resmi TBD. |
| MVP 2 | Jadwal: `/app/jadwal`, `/app/jadwal/semester`, `/app/kalender` | Jadwal harian/semester dan event kalender milik mahasiswa. |
| MVP 3 | Kelas: `/app/kelas`, detail, arsip | Kelas aktif, peserta, detail, dan arsip sesuai izin. |
| MVP 4 | Absensi: `/app/absensi`, `/app/asisten-lab/*` | Status kehadiran peran yang benar; aturan resmi dan jendela waktu TBD. |
| MVP 5 | Notifikasi dan berita | Inbox/notifikasi pengguna serta konten berita yang sumbernya disetujui. |
| Setelah MVP | RPS, kontrak, Jelajah, Obrolan, Media, MyAcademic, alat belajar, sosial, install, docs/changelog | Prioritas lanjutan; tiap integrasi dan kepemilikan data perlu keputusan pemilik. |

Urutan MVP mengikuti brief pemilik proyek; penentuan tanggal rilis dan ukuran keberhasilan belum diberikan.

## Sukses dan keputusan terbuka

- **Metrik keberhasilan, target kuantitatif, jadwal rilis, dan pemilik keputusan**: TBD (owner input needed).
- Sumber resmi/izin API, kebijakan penyimpanan dan retensi data, provider email, serta kebijakan unggah: TBD (owner input needed).
- Lihat juga `docs/AUDIT.md` untuk detail referensi yang tidak terbukti.

## Produk Android: sasaran finalisasi produksi

Aplikasi Flutter Android menyediakan workspace akademik native berbahasa Indonesia untuk mahasiswa dan, setelah aksesnya dipastikan, asisten lab. Implementasi saat ini adalah prototipe dengan fondasi autentikasi/API untuk sebagian resource serta mode demo lokal. Sasaran tahap berikutnya adalah mengganti perilaku demo dengan alur produksi yang menggunakan sumber resmi dan otorisasi server, kemudian menonaktifkan fixture pada artifact produksi. Pekerjaan ini belum boleh dianggap selesai hanya karena seluruh rute sudah tersedia.

### Prinsip produk

- Akun dan data setiap pengguna harus diverifikasi dan dibatasi di server; role dari UI saja tidak memberi izin.
- Pengguna harus dapat membedakan data tersinkron, cache, data belum tersedia, dan simulasi. Artifact produksi tidak boleh menyajikan fixture seolah-olah data pribadi yang nyata.
- Aksi akademik (presensi, pengumpulan tugas, perubahan nilai/KRS) hanya muncul setelah kontrak resmi, kelayakan, audit, dan kebijakan pemilik disetujui.
- Aplikasi harus tetap memberi state yang jujur saat offline, API gagal, sesi habis, atau sumber belum menyediakan data.
- Bahasa, aksesibilitas, dan tampilan light/dark tetap konsisten dengan desain CampusOS.

### Urutan kerja Android menuju produksi

| Tahap | Hasil yang diharapkan | Prasyarat / keputusan |
|---|---|---|
| P0 — Kesiapan operasi dan keamanan | Konfigurasi dev/prod yang tervalidasi; signing, versi, privasi, kebijakan sesi, logging aman, monitoring, dan prosedur rilis | Konfirmasi application ID `com.campusos.app`, domain/API produksi, pemilik operasi, kebijakan privasi dan retensi |
| P1 — Identitas dan fondasi data | Provisioning/onboarding akun yang disetujui, pemulihan akun, role yang authoritative, status sesi/refresh/logout yang dapat dipulihkan | Bukti identitas kampus, metode provisioning, provider email/SSO, dukungan dan proses pemblokiran akun |
| P2 — Data inti | Profil, tugas, jadwal, kalender, kelas, notifikasi memakai sumber produksi, pagination/refresh/cache dan observabilitas | API dan sumber data nyata; tiap gap dicatat dan ditutup melalui perubahan API terpisah |
| P3 — Penyelesaian modul | RPS, kontrak, komunikasi, media, berita, Jelajah, modul akademik dan asisten lab memakai API/sumber yang disetujui atau tetap disembunyikan | Issue API yang tersedia pada `docs/SPEC.md`; persetujuan pemilik data, akses dan retensi |
| P4 — Aksi resmi dan peluncuran | Presensi/pengumpulan atau aksi lain yang disetujui, UAT, hardening, signed release dan rollout | Model kebijakan, audit trail, idempotency, aturan kegagalan/duplikasi, support, persetujuan pemilik dan store listing |

Urutan detail tiap modul berada di tabel **Status mobile Android** pada `docs/SPEC.md`. Modul tanpa API/sumber/persetujuan tidak boleh diam-diam memakai fixture dalam server mode. Demo tetap tersedia hanya untuk pengembangan dan uji penerimaan, dipisahkan jelas dari distribusi produksi.

### Kriteria sukses rilis produksi

- Build release memakai HTTPS dan signing yang dikelola pemilik, tidak menyertakan rahasia, client secret, atau mode demo.
- Akses dan perubahan data diuji untuk akun berbeda serta role berbeda; semua otorisasi diberlakukan oleh server.
- Setiap layar memiliki loading, empty, error, offline dan stale-data behavior yang teruji; pesan tidak mengklaim keberhasilan sebelum server mengonfirmasi.
- Kontrak API, migrasi, retensi, dan sumber data sesuai kebijakan yang disetujui; tidak ada endpoint demo yang dianggap layanan resmi.
- Pemeriksaan format, analyze, unit/widget/contract test, integration test, build Android dan uji manual pada ukuran layar yang didukung lulus pada setiap PR fitur.
- Pemilik menetapkan target adopsi, crash-free sessions, waktu pemuatan, dukungan, jadwal rilis, dan pemilik data sebelum mengukur keberhasilan.
