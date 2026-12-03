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
