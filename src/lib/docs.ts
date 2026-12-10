// User documentation content. Plain data so docs search and global search can index it.
// Every article describes what CampusOS actually does today.
export type DocBlock =
  | { type: "p"; text: string }
  | { type: "steps"; items: string[] }
  | { type: "list"; items: string[] }
  | { type: "callout"; tone: "info" | "warning"; title: string; text: string };

export interface DocSection { id: string; heading: string; blocks: DocBlock[] }
export interface DocArticle {
  slug: string;
  title: string;
  category: "Mulai" | "Navigasi" | "Akademik" | "Kelas dan tugas" | "Fitur lain" | "PWA" | "Troubleshooting";
  summary: string;
  /** Feature status shown on the article. */
  status: "Tersedia" | "Untuk dosen dan admin" | "Belum tersedia";
  sections: DocSection[];
}

export const docCategories: DocArticle["category"][] = ["Mulai", "Navigasi", "Akademik", "Kelas dan tugas", "Fitur lain", "PWA", "Troubleshooting"];

const p = (text: string): DocBlock => ({ type: "p", text });
const steps = (...items: string[]): DocBlock => ({ type: "steps", items });
const list = (...items: string[]): DocBlock => ({ type: "list", items });
const info = (title: string, text: string): DocBlock => ({ type: "callout", tone: "info", title, text });
const warn = (title: string, text: string): DocBlock => ({ type: "callout", tone: "warning", title, text });

export const docs: DocArticle[] = [
  { slug: "mulai", title: "Mendaftar dan masuk", category: "Mulai", status: "Tersedia",
    summary: "Buat akun dengan email kampus, verifikasi, lengkapi profil dan masuk.",
    sections: [
      { id: "apa-itu", heading: "Apa itu CampusOS", blocks: [
        p("CampusOS mengumpulkan jadwal, kelas, KRS, absensi, tugas, nilai, bimbingan, berita dan obrolan kelas dalam satu aplikasi yang bisa dibuka di ponsel, tablet dan komputer."),
        warn("Bukan aplikasi resmi", "CampusOS adalah layanan independen, bukan SIM Kuliah, EdLink atau Google Classroom. Jangan memasukkan kata sandi sistem kampus lain. Jika data berbeda, catatan resmi kampus yang berlaku."),
      ] },
      { id: "daftar", heading: "Mendaftar", blocks: [
        steps(
          "Buka Daftar akun baru dari halaman Masuk.",
          "Isi nama, email kampus yang berakhiran ac.id dan kata sandi minimal 12 karakter.",
          "Buka email verifikasi dari CampusOS lalu klik tautannya.",
          "Lengkapi profil: NPM, program studi dan angkatan.",
        ),
        info("Peran dosen dan asisten", "Semua akun baru adalah mahasiswa. Dosen dan asisten mengajukan peran di Kelola akun; admin yang menyetujuinya."),
      ] },
      { id: "masuk", heading: "Masuk dan keluar", blocks: [
        steps("Buka halaman Masuk.", "Isi email atau NIM dan kata sandi.", "Tekan Masuk. Mahasiswa dan asisten masuk ke Beranda; dosen dan admin ke area staf."),
        list(
          "Lupa kata sandi: pilih Lupa kata sandi? dan ikuti tautan di email.",
          "Email belum terverifikasi: minta kirim ulang email verifikasi dari pesan di halaman Masuk.",
          "Keluar: buka Lainnya atau menu akun lalu pilih Keluar.",
        ),
      ] },
    ] },

  { slug: "navigasi", title: "Navigasi aplikasi", category: "Navigasi", status: "Tersedia",
    summary: "Lima tujuan utama di ponsel, rail di tablet, sidebar di desktop, dan pencarian.",
    sections: [
      { id: "utama", heading: "Menu utama", blocks: [
        p("Beranda, Jadwal, Kelas, Tugas dan Lainnya ada di navigasi bawah pada ponsel dan di sisi kiri pada layar lebar. Menu lain seperti Absensi, MyAcademic, Obrolan, Media, Jelajah dan Berita ada di Lainnya."),
        p("Gunakan tombol cari di kepala halaman untuk menemukan kelas, tugas, jadwal, halaman dan panduan."),
      ] },
      { id: "staf", heading: "Area staf", blocks: [
        p("Dosen dan admin bekerja di /staff: kelas yang diajar, absensi, tugas dan penilaian, RPS, kontrak, bimbingan, serta menu admin. Asisten membuka jadwal dan absensi praktikum di /staff/asisten."),
      ] },
    ] },

  { slug: "jadwal", title: "Jadwal dan kalender", category: "Akademik", status: "Tersedia",
    summary: "Jadwal hari ini, jadwal semester dan kalender mingguan dari kelas Anda.",
    sections: [
      { id: "sumber", heading: "Dari mana jadwal berasal", blocks: [
        p("Jadwal dibuat dari pertemuan mingguan setiap kelas yang Anda ikuti, ajar atau asisteni, selama tanggal semester berlangsung, dalam waktu WIB."),
        list("Jadwal hari ini: kelas per hari dan tenggat tugas.", "Jadwal semester: daftar mata kuliah dan hari serta jamnya.", "Kalender: tampilan mingguan dengan filter jenis acara."),
        info("Jadwal kosong?", "Pastikan Anda sudah terdaftar di kelas (lihat KRS). Jika jam atau ruang salah, hubungi dosen atau admin program studi."),
      ] },
    ] },

  { slug: "absensi", title: "Absensi dengan kode QR", category: "Akademik", status: "Tersedia",
    summary: "Pindai kode QR dosen untuk mencatat kehadiran dan lihat rekap Anda.",
    sections: [
      { id: "cara", heading: "Cara absen", blocks: [
        steps("Saat dosen atau asisten membuka sesi absensi, kode QR tampil di layar kelas.", "Pindai dengan kamera ponsel. Tautan membuka halaman Absensi CampusOS.", "Kehadiran tercatat dan pesan Absen berhasil muncul."),
        warn("Kode berganti setiap 30 detik", "Kode hanya berlaku untuk mahasiswa yang terdaftar di kelas itu dan selama sesi terbuka. Kode yang difoto lalu dibagikan akan cepat kedaluwarsa."),
      ] },
      { id: "rekap", heading: "Rekap kehadiran", blocks: [
        p("Halaman Absensi menampilkan persentase dan jumlah hadir, izin, sakit dan alpa per kelas. Detail per pertemuan ada di Presensi pada halaman kelas. Izin dan sakit ditandai oleh dosen atau asisten."),
      ] },
    ] },

  { slug: "krs-nilai", title: "KRS, KHS, kartu mahasiswa dan keuangan", category: "Akademik", status: "Tersedia",
    summary: "Modul MyAcademic untuk rencana studi, nilai, kartu digital dan tagihan.",
    sections: [
      { id: "krs", heading: "KRS", blocks: [
        list("Tambah kelas dari Jelajah atau dengan kode kelas dari dosen.", "Batas 24 SKS per semester dan kapasitas kelas berlaku.", "Menambah atau menghapus kelas hanya bisa selama masa pengisian KRS."),
      ] },
      { id: "khs", heading: "KHS dan kartu mahasiswa", blocks: [
        p("KHS menampilkan nilai yang sudah diterbitkan, IPS per semester dan IPK. Kartu mahasiswa digital menampilkan NPM, program studi dan status aktif; kartu ini bukan pengganti kartu resmi kampus."),
      ] },
      { id: "keuangan", heading: "Keuangan", blocks: [
        info("Hanya informasi", "Tagihan dimuat oleh bagian keuangan. Pembayaran dilakukan lewat kanal resmi kampus; CampusOS tidak memproses pembayaran."),
      ] },
    ] },

  { slug: "rps-kontrak", title: "RPS, kontrak kuliah dan bimbingan", category: "Akademik", status: "Tersedia",
    summary: "Dokumen kelas dari dosen dan bimbingan dengan dosen wali atau pembimbing.",
    sections: [
      { id: "dokumen", heading: "RPS dan kontrak kuliah", blocks: [
        p("Pilih kelas untuk membaca rencana pembelajaran per pertemuan, komponen penilaian dan kontrak kuliah yang diterbitkan dosen."),
      ] },
      { id: "bimbingan", heading: "Bimbingan", blocks: [
        list("Ajukan konsultasi akademik ke dosen wali dari menu Bimbingan.", "Usulkan judul tugas akhir dan catat log bimbingan bersama dosen pembimbing."),
      ] },
    ] },

  { slug: "kelas", title: "Kelas, Jelajah dan arsip", category: "Kelas dan tugas", status: "Tersedia",
    summary: "Kelas yang Anda ikuti, katalog kelas semester aktif dan kelas lama.",
    sections: [
      { id: "kelas", heading: "Halaman kelas", blocks: [
        p("Setiap kelas menampilkan pertemuan, tugas dan informasi kelas, beserta tautan ke presensi dan grup obrolan kelas."),
      ] },
      { id: "jelajah", heading: "Jelajah", blocks: [
        p("Cari kelas semester aktif berdasarkan kode atau nama, lalu pilih Ikuti kelas, atau masukkan kode kelas dari dosen. Aturan KRS tetap berlaku."),
      ] },
    ] },

  { slug: "tugas", title: "Tugas dan pengumpulan", category: "Kelas dan tugas", status: "Tersedia",
    summary: "Daftar tugas menurut tenggat, jawaban online dan lampiran.",
    sections: [
      { id: "daftar", heading: "Daftar tugas", blocks: [
        p("Tugas dikelompokkan menjadi Ditugaskan, Belum diserahkan dan Selesai, lalu menurut tenggat. Tugas tanpa tenggat tidak pernah dianggap terlambat."),
      ] },
      { id: "kumpul", heading: "Mengumpulkan", blocks: [
        steps("Buka tugas.", "Tulis jawaban dan tambahkan hingga tiga lampiran (PDF, gambar atau teks, maksimal 4 MB).", "Tekan Kumpulkan. Anda bisa memperbarui jawaban sampai tugas dinilai."),
        info("Terlambat", "Setelah tenggat, pengumpulan hanya diterima jika dosen mengizinkan; jawaban ditandai Terlambat."),
      ] },
    ] },

  { slug: "obrolan-media", title: "Obrolan, media dan berita", category: "Fitur lain", status: "Tersedia",
    summary: "Pesan pribadi dan grup kelas, berkas Anda, serta berita kampus.",
    sections: [
      { id: "obrolan", heading: "Obrolan", blocks: [
        list(
          "Mulai obrolan dengan orang yang berada di kelas yang sama. Setiap kelas punya grup sendiri.",
          "Pesan berupa teks hingga 2000 karakter dengan satu lampiran opsional.",
          "Laporkan pesan yang melanggar, atau blokir pengirim. Admin hanya melihat pesan yang dilaporkan.",
          "Pesan dihapus otomatis setelah 12 bulan.",
        ),
      ] },
      { id: "media", heading: "Media", blocks: [
        p("Media berisi berkas yang Anda unggah dari halaman Media, obrolan dan tugas. Berkas bersifat privat dan dibuka lewat tautan sementara. Batas 50 berkas per akun."),
      ] },
      { id: "berita", heading: "Berita", blocks: [p("Berita diterbitkan admin kampus di CampusOS. Anda bisa melaporkan berita yang keliru.")] },
    ] },

  { slug: "profil-notifikasi", title: "Akun, notifikasi dan privasi", category: "Fitur lain", status: "Tersedia",
    summary: "Ubah kata sandi dan email, kelola sesi, notifikasi, unduh data atau hapus akun.",
    sections: [
      { id: "akun", heading: "Kelola akun", blocks: [
        list("Ubah kata sandi dan email.", "Lihat dan akhiri sesi di perangkat lain.", "Ajukan peran asisten atau dosen.", "Unduh salinan data atau minta penghapusan akun (permanen setelah 30 hari)."),
      ] },
      { id: "notifikasi", heading: "Notifikasi", blocks: [p("Notifikasi muncul untuk tugas baru, nilai, pengumuman kelas, keputusan peran dan pesan baru. Atur jenisnya di Pengaturan.")] },
    ] },

  { slug: "pasang-aplikasi", title: "Memasang CampusOS di perangkat", category: "PWA", status: "Tersedia",
    summary: "Pasang ke layar utama di Android, iPhone dan desktop.",
    sections: [
      { id: "android", heading: "Android dan desktop", blocks: [steps("Buka CampusOS di Chrome atau Edge.", "Pilih Instal aplikasi dari menu browser atau ikon pasang di bilah alamat.", "Konfirmasi.")] },
      { id: "ios", heading: "iPhone dan iPad", blocks: [steps("Buka CampusOS di Safari.", "Ketuk Bagikan.", "Pilih Tambahkan ke Layar Utama.")] },
    ] },

  { slug: "offline-update", title: "Offline dan pembaruan", category: "PWA", status: "Tersedia",
    summary: "Apa yang terjadi saat koneksi terputus dan saat versi baru tersedia.",
    sections: [
      { id: "offline", heading: "Offline", blocks: [p("Saat offline, banner memberi tahu bahwa data akun tidak dapat dimuat. Tindakan yang perlu koneksi tidak diantrekan; ulangi setelah koneksi kembali.")] },
      { id: "update", heading: "Pembaruan", blocks: [p("Jika versi baru tersedia, banner menawarkan Muat ulang. Simpan pekerjaan Anda terlebih dahulu.")] },
    ] },

  { slug: "masalah-umum", title: "Mengatasi masalah umum", category: "Troubleshooting", status: "Tersedia",
    summary: "Gagal masuk, email tidak datang, kelas atau nilai tidak muncul.",
    sections: [
      { id: "masuk", heading: "Tidak bisa masuk", blocks: [list("Periksa email atau NIM dan kata sandi.", "Verifikasi email jika diminta.", "Gunakan Lupa kata sandi untuk membuat kata sandi baru.", "Terlalu banyak percobaan: tunggu beberapa menit.")] },
      { id: "email", heading: "Email tidak datang", blocks: [p("Periksa folder spam, pastikan alamat ac.id benar, lalu minta kirim ulang. Email verifikasi dan reset berlaku terbatas.")] },
      { id: "data", heading: "Kelas, jadwal atau nilai tidak muncul", blocks: [p("Kelas muncul setelah Anda terdaftar; nilai setelah diterbitkan. Data akademik dimasukkan dosen dan admin, jadi hubungi mereka untuk koreksi.")] },
      { id: "kontak", heading: "Masih bermasalah", blocks: [p("Hubungi kami lewat email di halaman Bantuan. Jangan mengirim kata sandi.")] },
    ] },

  { slug: "batasan-integrasi", title: "Batasan integrasi", category: "Troubleshooting", status: "Belum tersedia",
    summary: "CampusOS belum tersambung otomatis ke sistem kampus.",
    sections: [
      { id: "batas", heading: "Yang belum tersambung", blocks: [
        p("CampusOS tidak menarik data otomatis dari SIM Kuliah, EdLink atau Google Classroom. Data kelas, nilai dan keuangan dimasukkan atau diimpor oleh admin kampus melalui CampusOS."),
        warn("Catatan resmi", "Jika ada perbedaan, catatan resmi kampus yang berlaku. Laporkan perbedaan ke admin program studi."),
      ] },
    ] },
];

export const docBySlug = (slug: string) => docs.find((d) => d.slug === slug);

export function docText(d: DocArticle) {
  return [d.title, d.summary, ...d.sections.flatMap((s) => [s.heading, ...s.blocks.flatMap((b) => (b.type === "callout" ? [b.title, b.text] : "text" in b ? [b.text] : "items" in b ? b.items : []))])].join(" ").toLowerCase();
}
