// User documentation content (WIREFRAME P02/P03). Plain data so docs search and global search can index it.
// Every article describes what the PROTOTYPE actually does and labels simulated parts.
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
  /** Feature status shown on the article (docs must not claim production features). */
  status: "Tersedia di prototipe" | "Simulasi" | "Belum tersedia";
  sections: DocSection[];
}

export const docCategories: DocArticle["category"][] = ["Mulai", "Navigasi", "Akademik", "Kelas dan tugas", "Fitur lain", "PWA", "Troubleshooting"];

const p = (text: string): DocBlock => ({ type: "p", text });
const steps = (...items: string[]): DocBlock => ({ type: "steps", items });
const list = (...items: string[]): DocBlock => ({ type: "list", items });
const info = (title: string, text: string): DocBlock => ({ type: "callout", tone: "info", title, text });
const warn = (title: string, text: string): DocBlock => ({ type: "callout", tone: "warning", title, text });

export const docs: DocArticle[] = [
  { slug: "mulai", title: "Mulai dan masuk demo", category: "Mulai", status: "Simulasi",
    summary: "Masuk dengan akun demo dan kenali isi beranda.",
    sections: [
      { id: "apa-itu", heading: "Apa itu CampusOS", blocks: [
        p("CampusOS adalah prototipe ruang akademik untuk mahasiswa. Jadwal, tugas, kelas dan dokumen akademik dikumpulkan dalam satu aplikasi yang bisa dibuka di ponsel, tablet dan komputer."),
        p("Semua data di prototipe adalah data contoh. Nama mahasiswa, dosen, mata kuliah dan nilai kehadiran dibuat khusus untuk demo."),
        warn("Bukan aplikasi resmi", "CampusOS bukan aplikasi resmi kampus, SIM Kuliah, EdLink atau Google Classroom. Jangan memasukkan akun SIM atau SIMPEG Anda yang asli."),
      ] },
      { id: "masuk", heading: "Masuk dengan akun demo", blocks: [
        steps(
          "Buka halaman Masuk dari tombol Masuk di kanan atas atau tombol Buka aplikasi di beranda situs.",
          "Pilih akun demo: Mahasiswa Demo untuk peran mahasiswa biasa, atau Asisten Demo untuk mahasiswa yang juga menjadi asisten lab.",
          "Kolom email sudah terisi dengan email demo. Isi kata sandi dengan teks apa saja; prototipe tidak memeriksa kata sandi.",
          "Tekan Masuk demo. Setelah sekitar satu detik Anda diarahkan ke Beranda aplikasi.",
        ),
        info("Kata sandi tidak disimpan", "Kata sandi yang Anda ketik tidak disimpan dan tidak dikirim ke mana pun. Prototipe hanya menyimpan peran akun demo di perangkat Anda."),
      ] },
      { id: "kesalahan-masuk", heading: "Jika gagal masuk", blocks: [
        list(
          "Kolom kosong: pesan kesalahan muncul di bawah kolom yang belum diisi.",
          "Offline: tombol Masuk demo menampilkan pesan bahwa koneksi diperlukan. Sambungkan kembali lalu coba lagi.",
          "Sesi berakhir: bila Anda diarahkan ke halaman Masuk dengan pesan sesi berakhir, cukup masuk lagi. Anda akan kembali ke halaman yang tadi dibuka.",
        ),
      ] },
      { id: "beranda", heading: "Mengenal beranda", blocks: [
        p("Beranda menjawab pertanyaan harian: kelas apa hari ini, apakah absensi sudah dibuka, dan tugas mana yang paling dekat tenggatnya."),
        list(
          "Panel ringkasan hari ini berisi kelas berikutnya dan status absensi.",
          "Pintasan menuju Jadwal, Absensi, RPS dan MyAcademic.",
          "Daftar tugas terdekat dan kelas aktif.",
          "Berita kampus contoh di bagian bawah.",
        ),
        p("Jam di prototipe dibekukan pada Senin, 30 November 2026 pukul 09.20 WIB supaya semua keadaan bisa dicoba ulang dengan hasil yang sama."),
      ] },
      { id: "keluar", heading: "Keluar dari sesi demo", blocks: [
        steps("Buka Lainnya.", "Tekan Keluar di bagian bawah.", "Konfirmasi di dialog. Sesi demo dihapus dan Anda kembali ke halaman Masuk."),
      ] },
    ] },

  { slug: "navigasi", title: "Navigasi aplikasi", category: "Navigasi", status: "Tersedia di prototipe",
    summary: "Lima tujuan utama di ponsel, rail di tablet, sidebar di desktop.",
    sections: [
      { id: "ponsel", heading: "Di ponsel", blocks: [
        p("Navigasi bawah selalu berisi lima tujuan: Beranda, Jadwal, Kelas, Tugas dan Lainnya. Fitur lain seperti Absensi, RPS, Obrolan dan Pengaturan dibuka dari Lainnya."),
        p("Di halaman detail, tombol kembali muncul di kiri atas. Tab navigasi bawah tetap menandai bagian induknya, misalnya detail tugas tetap menandai Tugas."),
      ] },
      { id: "tablet", heading: "Di tablet", blocks: [
        p("Tablet memakai rail ikon di sisi kiri. Setiap ikon punya label, dan menu lengkap bisa dibuka sebagai panel samping."),
      ] },
      { id: "desktop", heading: "Di desktop", blocks: [
        p("Desktop memakai sidebar penuh dengan kelompok Utama, Akademik, Kelas dan komunikasi, Akun serta Bantuan. Sidebar bisa diciutkan menjadi ikon saja; pilihan ini diingat di perangkat Anda."),
        p("Breadcrumb di bagian atas konten menunjukkan posisi halaman dan bisa dipakai untuk kembali ke halaman induk."),
      ] },
      { id: "pencarian", heading: "Pencarian global", blocks: [
        p("Tombol cari di header membuka pencarian yang mencakup halaman aplikasi, kelas, tugas dan panduan ini. Hasil hanya berasal dari data contoh."),
      ] },
      { id: "keyboard", heading: "Menggunakan keyboard", blocks: [
        list(
          "Tekan Tab pertama kali untuk memunculkan tautan Lewati ke konten utama.",
          "Tab berpindah antarkontrol; Enter atau Spasi menekan tombol.",
          "Tombol panah berpindah antar tab dan pilihan segmen.",
          "Escape menutup dialog, menu dan panel samping.",
        ),
      ] },
    ] },

  { slug: "jadwal", title: "Jadwal hari ini, semester dan kalender", category: "Akademik", status: "Tersedia di prototipe",
    summary: "Lihat kelas hari ini, daftar semester dan kalender mingguan.",
    sections: [
      { id: "hari-ini", heading: "Jadwal hari ini", blocks: [
        p("Tab Jadwal menampilkan kelas hari ini berurutan menurut jam. Setiap baris memuat jam mulai dan selesai, nama mata kuliah, ruang bila diketahui, dan sumber data contoh."),
        p("Status Sedang berlangsung, Berikutnya dan Selesai dihitung dari jam demo 09.20 WIB."),
      ] },
      { id: "semester", heading: "Jadwal semester", blocks: [
        steps(
          "Dari Jadwal, buka Jadwal semester.",
          "Pilih periode di kotak semester. Anda bisa mengetik untuk mencari, misalnya 2025.",
          "Cari mata kuliah dengan kolom pencarian. Hasil disaring hanya dalam semester yang dipilih.",
        ),
        info("Periode tanpa data", "Beberapa periode contoh sengaja kosong untuk menunjukkan tampilan saat belum ada jadwal."),
      ] },
      { id: "kalender", heading: "Kalender mingguan", blocks: [
        p("Kalender menyatukan jadwal kuliah, praktikum dan tenggat tugas dalam satu minggu. Legenda warna selalu disertai label jenis acara."),
        list(
          "Gunakan Sebelumnya, Hari ini dan Berikutnya untuk berpindah minggu.",
          "Saring menurut jenis acara atau sumber data.",
          "Di ponsel, kalender tampil sebagai strip tanggal dan daftar agenda.",
          "Pilih acara tugas untuk membuka detail tugas.",
        ),
        p("Semua waktu memakai zona WIB. Dua kelas yang bentrok ditampilkan berdampingan dengan label bentrok."),
      ] },
    ] },

  { slug: "absensi", title: "Absensi dan batas waktu", category: "Akademik", status: "Simulasi",
    summary: "Kapan tombol absensi muncul dan apa artinya hasil demo.",
    sections: [
      { id: "status", heading: "Membaca status absensi", blocks: [
        p("Halaman Absensi menunjukkan status waktu absensi untuk kelas yang sedang atau akan berlangsung."),
        list(
          "Belum masuk waktu absensi: tombol belum aktif. Jam buka ditampilkan.",
          "Absensi dibuka: tombol Catat kehadiran aktif sampai batas waktu.",
          "Tercatat (demo): hasil simulasi, bukan kehadiran resmi.",
          "Waktu absensi berakhir: tombol tidak lagi tersedia.",
        ),
      ] },
      { id: "mencatat", heading: "Mencatat kehadiran demo", blocks: [
        steps(
          "Buka Lainnya lalu Absensi, atau tekan status absensi di Beranda.",
          "Periksa nama kelas dan jam pada panel status.",
          "Tekan Catat kehadiran, lalu konfirmasi kelas di dialog.",
          "Tunggu proses selesai. Hasil ditandai Tercatat (demo).",
        ),
        warn("Tidak tercatat di sistem kampus", "Absensi di CampusOS hanya simulasi. Untuk presensi resmi, gunakan sistem kampus. Prototipe tidak memindai QR, tidak membaca lokasi dan tidak mengirim data ke mana pun."),
      ] },
      { id: "offline", heading: "Saat offline", blocks: [
        p("Tombol absensi dinonaktifkan dengan alasan Perlu koneksi internet. Absensi tidak pernah diantrekan untuk dikirim nanti."),
      ] },
      { id: "presensi-kelas", heading: "Rekap presensi per kelas", blocks: [
        p("Di detail kelas, Detail presensi menampilkan rekap pertemuan contoh: hadir, sakit, izin dan alpa. Angka ini contoh dan tidak berasal dari sistem kampus."),
      ] },
    ] },

  { slug: "rps-kontrak", title: "RPS dan kontrak kuliah", category: "Akademik", status: "Simulasi",
    summary: "Cari dokumen per semester dan unduh format RPS contoh.",
    sections: [
      { id: "rps", heading: "Mencari RPS", blocks: [
        steps(
          "Buka Lainnya lalu RPS.",
          "Pilih semester, lalu cari menurut kode atau nama mata kuliah.",
          "Di desktop hasil tampil sebagai tabel; di ponsel sebagai kartu dengan label.",
        ),
        p("Tombol unduh hanya muncul bila berkas contoh tersedia. Baris tanpa berkas diberi keterangan Berkas belum tersedia."),
        info("Berkas contoh", "Unduhan RPS adalah simulasi. Berkas yang ditawarkan adalah format contoh, bukan RPS resmi program studi."),
      ] },
      { id: "kontrak", heading: "Kontrak kuliah", blocks: [
        p("Kontrak kuliah dipisahkan dari RPS. Prototipe hanya menampilkan data mata kuliah seperti kode, nama dan SKS, karena isi kontrak belum tersedia di referensi."),
      ] },
    ] },

  { slug: "asisten-lab", title: "Fitur asisten lab", category: "Akademik", status: "Simulasi",
    summary: "Hanya untuk akun demo asisten: absensi dan jadwal pendampingan.",
    sections: [
      { id: "akses", heading: "Siapa yang bisa membuka", blocks: [
        p("Menu Asisten lab hanya tampil untuk akun Asisten Demo. Jika akun Mahasiswa Demo membuka alamatnya langsung, halaman menampilkan Akses tidak tersedia."),
        steps("Masuk dengan akun Asisten Demo, atau ganti peran lewat Panel demo.", "Buka Lainnya lalu bagian Asisten lab."),
      ] },
      { id: "absensi-asisten", heading: "Absensi asisten", blocks: [
        p("Absensi asisten terpisah dari absensi mahasiswa. Daftar praktikum menunjukkan setiap pertemuan dengan status Masuk, Tidak masuk atau Belum masuk."),
        warn("Simulasi", "Status kehadiran asisten adalah data contoh dan tidak diteruskan ke laboratorium atau program studi."),
      ] },
      { id: "jadwal-asisten", heading: "Jadwal pendampingan", blocks: [
        p("Jadwal asisten menampilkan praktikum yang Anda dampingi dalam periode yang dipilih."),
      ] },
    ] },

  { slug: "kelas", title: "Kelas dan arsip", category: "Kelas dan tugas", status: "Tersedia di prototipe",
    summary: "Kelas aktif, detail kelas, peserta dan kelas yang diarsipkan.",
    sections: [
      { id: "daftar", heading: "Daftar kelas", blocks: [
        p("Tab Kelas menampilkan kelas aktif semester ini. Saring menurut jenis Akademik atau Umum, dan cari menurut nama atau kode."),
      ] },
      { id: "detail", heading: "Detail kelas", blocks: [
        p("Detail kelas memiliki tab Sesi, Asesmen, Peserta, Kelompok dan Info. Tab yang belum memiliki data contoh menampilkan keterangan bahwa isinya belum tersedia di prototipe."),
        list(
          "Peserta: daftar nama demo dengan pencarian.",
          "Info: dosen, metode, ruang dan sumber data contoh.",
          "Detail presensi: rekap pertemuan contoh.",
        ),
      ] },
      { id: "arsip", heading: "Kelas diarsipkan", blocks: [
        p("Kelas dari semester sebelumnya ada di Kelas diarsipkan. Isinya hanya bisa dibaca."),
      ] },
      { id: "batasan", heading: "Batasan", blocks: [
        info("Bergabung ke kelas", "Bergabung atau menambah kelas hanya ditampilkan sebagai penjelasan. Prototipe tidak mendaftarkan Anda ke kelas mana pun."),
      ] },
    ] },

  { slug: "tugas", title: "Tugas dan lampiran", category: "Kelas dan tugas", status: "Simulasi",
    summary: "Filter tugas, buka detail, tambah lampiran dan tandai selesai.",
    sections: [
      { id: "daftar", heading: "Daftar tugas", blocks: [
        p("Tugas dikelompokkan menurut status: Ditugaskan, Belum diserahkan dan Selesai. Ditugaskan dibagi lagi menjadi Tanpa tenggat, Minggu ini dan Minggu depan."),
        list(
          "Tenggat ditampilkan sebagai tanggal dan waktu tersisa, misalnya 2 hari lagi.",
          "Tugas yang melewati tenggat diberi label Terlambat dengan ikon.",
          "Tugas tanpa tenggat tidak pernah dianggap terlambat.",
        ),
      ] },
      { id: "lampiran", heading: "Menambah lampiran", blocks: [
        steps(
          "Buka detail tugas.",
          "Di bagian Tugas Anda, tekan Tambah lampiran.",
          "Pilih berkas contoh. Kemajuan unggah ditampilkan, lalu lampiran siap.",
          "Hapus lampiran dengan tombol silang di barisnya.",
        ),
        info("Unggahan simulasi", "Berkas tidak benar-benar diunggah. Prototipe juga bisa menampilkan unggahan gagal agar Anda bisa mencoba ulang."),
      ] },
      { id: "selesai", heading: "Menandai selesai", blocks: [
        steps("Tekan Tandai sebagai selesai.", "Konfirmasi di dialog. Dialog tetap terbuka sampai proses selesai.", "Status berubah menjadi Selesai (demo)."),
        warn("Tenggat lewat", "Untuk tugas yang tidak menerima keterlambatan, tombol dinonaktifkan setelah tenggat dengan alasan yang ditulis di bawah tombol."),
      ] },
      { id: "komentar", heading: "Komentar", blocks: [
        p("Komentar kelas terlihat oleh semua peserta contoh. Komentar pribadi hanya untuk Anda dan dosen. Keduanya hanya tersimpan selama sesi demo."),
      ] },
    ] },

  { slug: "profil-notifikasi", title: "Profil, notifikasi dan pengaturan", category: "Fitur lain", status: "Simulasi",
    summary: "Ubah preferensi notifikasi dan lihat profil demo.",
    sections: [
      { id: "profil", heading: "Profil dan akun", blocks: [
        p("Profil menampilkan nama, NIM demo dan program studi contoh. Kelola akun menampilkan pengaturan akun sebagai simulasi; perubahan tidak dikirim ke sistem kampus."),
      ] },
      { id: "notifikasi", heading: "Notifikasi", blocks: [
        list(
          "Notifikasi baru diberi tanda Belum dibaca.",
          "Pilih notifikasi untuk membuka tugas atau kelas terkait.",
          "Tandai semua dibaca berlaku selama sesi demo.",
        ),
        info("Tanpa notifikasi push", "Prototipe tidak meminta izin notifikasi browser dan tidak mengirim notifikasi push."),
      ] },
      { id: "pengaturan", heading: "Pengaturan", blocks: [
        p("Setiap sakelar menyimpan pilihan secara simulasi. Saat menyimpan, status Menyimpan muncul, lalu Tersimpan (demo). Jika gagal, sakelar kembali ke posisi sebelumnya dan pesan kesalahan ditampilkan."),
        p("Saat offline, sakelar dinonaktifkan dengan alasan Perlu koneksi internet."),
      ] },
    ] },

  { slug: "fitur-lain", title: "Jelajah, obrolan dan alat belajar", category: "Fitur lain", status: "Simulasi",
    summary: "Fitur pendamping yang ditampilkan sebagai pratinjau.",
    sections: [
      { id: "jelajah", heading: "Jelajah", blocks: [
        p("Jelajah menampilkan contoh kelas terbuka dari kelompok Kelas Merdeka dan SPADA. Pendaftaran tidak dilakukan; tombol daftar menampilkan penjelasan."),
      ] },
      { id: "obrolan", heading: "Obrolan", blocks: [
        p("Obrolan berisi percakapan contoh dengan teman sekelas. Pesan yang Anda kirim hanya tampil di perangkat ini."),
        warn("Saat offline", "Pesan yang ditulis saat offline ditandai Belum terkirim dan tidak dikirim otomatis."),
      ] },
      { id: "berita", heading: "Berita dan media", blocks: [
        p("Berita kampus dan kabar pendidikan adalah artikel contoh. Media menampilkan daftar berkas contoh yang pernah diunggah."),
      ] },
      { id: "alat-belajar", heading: "Alat belajar", blocks: [
        p("Alat belajar menampilkan pratinjau seperti kuis, flashcard dan panduan belajar."),
        warn("Belum memakai AI", "Alat belajar tidak terhubung ke layanan AI. Materi kuliah dan data pribadi tidak dikirim ke mana pun."),
      ] },
      { id: "myacademic", heading: "MyAcademic", blocks: [
        p("MyAcademic berisi pintasan layanan akademik. Modul yang belum ada di referensi menampilkan keterangan Tampilan modul belum tersedia, tanpa nilai, KRS atau data keuangan."),
      ] },
    ] },

  { slug: "pasang-aplikasi", title: "Memasang CampusOS di perangkat", category: "PWA", status: "Tersedia di prototipe",
    summary: "Pasang di Android, iPhone dan desktop.",
    sections: [
      { id: "android", heading: "Android", blocks: [
        steps("Buka CampusOS di Chrome.", "Buka menu titik tiga.", "Pilih Instal aplikasi atau Tambahkan ke layar utama.", "Buka CampusOS dari ikon di layar utama."),
      ] },
      { id: "iphone", heading: "iPhone dan iPad", blocks: [
        steps("Buka CampusOS di Safari.", "Ketuk tombol Bagikan.", "Pilih Tambahkan ke Layar Utama, lalu Tambah."),
        info("Tidak ada prompt otomatis", "Safari tidak menampilkan tombol pasang otomatis. CampusOS hanya menampilkan petunjuk ini, bukan prompt tiruan."),
      ] },
      { id: "desktop", heading: "Desktop", blocks: [
        p("Di Chrome atau Edge, gunakan ikon pasang di kolom alamat bila tersedia. Halaman Pasang aplikasi di dalam aplikasi menampilkan tombol Pasang hanya jika browser mendukungnya."),
      ] },
      { id: "terpasang", heading: "Setelah terpasang", blocks: [
        p("Aplikasi terbuka tanpa bilah browser dan tombol pasang disembunyikan. Panel demo bisa mensimulasikan status Terpasang untuk melihat tampilannya."),
      ] },
    ] },

  { slug: "offline-update", title: "Offline dan pembaruan", category: "PWA", status: "Simulasi",
    summary: "Apa yang tetap bisa dibuka tanpa internet dan cara memperbarui aplikasi.",
    sections: [
      { id: "offline", heading: "Saat offline", blocks: [
        p("Banner Anda sedang offline muncul di atas konten. Kerangka aplikasi dan data contoh terakhir tetap tampil."),
        list(
          "Absensi, kirim pesan, simpan pengaturan dan unggah lampiran dinonaktifkan dengan alasan.",
          "Tidak ada tindakan yang diantrekan untuk dikirim otomatis.",
          "Saat koneksi kembali, data dimuat ulang dan waktu pembaruan terakhir diperbarui.",
        ),
      ] },
      { id: "usang", heading: "Data usang", blocks: [
        p("Bila data belum diperbarui, catatan Data mungkin sudah usang muncul bersama waktu pembaruan terakhir dan tombol Perbarui."),
      ] },
      { id: "pembaruan", heading: "Pembaruan aplikasi", blocks: [
        steps("Saat versi baru tersedia, banner pembaruan muncul.", "Simpan pekerjaan yang sedang diisi.", "Tekan Muat ulang untuk memperbarui."),
        info("Tidak dimuat ulang paksa", "Aplikasi tidak memuat ulang sendiri saat Anda sedang mengisi formulir."),
      ] },
      { id: "panel-demo", heading: "Mencoba keadaan ini", blocks: [
        p("Buka Panel demo di pojok kanan bawah untuk mematikan koneksi, memunculkan banner pembaruan, atau mengubah keadaan halaman menjadi memuat, kosong, galat atau usang. Anda juga bisa menambahkan ?state=error pada alamat halaman."),
      ] },
    ] },

  { slug: "masalah-umum", title: "Mengatasi masalah umum", category: "Troubleshooting", status: "Tersedia di prototipe",
    summary: "Data tidak muncul, tombol nonaktif, atau notifikasi tidak masuk.",
    sections: [
      { id: "data-kosong", heading: "Data tidak muncul", blocks: [
        list(
          "Periksa semester yang dipilih. Beberapa periode contoh memang kosong.",
          "Hapus kata kunci pencarian dengan tombol silang di kolom cari.",
          "Buka Panel demo dan pastikan State halaman berada di Normal.",
          "Bila muncul Data belum dapat dimuat, tekan Coba lagi.",
        ),
      ] },
      { id: "tombol-nonaktif", heading: "Tombol tidak bisa ditekan", blocks: [
        p("Tombol nonaktif selalu disertai alasan di bawahnya. Alasan yang paling sering:"),
        list(
          "Perlu koneksi internet: sambungkan kembali perangkat.",
          "Belum masuk waktu absensi: tunggu jam buka yang tertera.",
          "Tenggat sudah lewat: tugas tidak menerima penyerahan terlambat.",
        ),
      ] },
      { id: "notifikasi", heading: "Notifikasi tidak masuk", blocks: [
        p("Prototipe tidak mengirim notifikasi push. Notifikasi contoh hanya tampil di halaman Notifikasi."),
      ] },
      { id: "akses", heading: "Akses tidak tersedia", blocks: [
        p("Halaman asisten lab hanya untuk akun Asisten Demo. Ganti peran di Panel demo atau masuk ulang dengan akun tersebut."),
      ] },
      { id: "masih-bermasalah", heading: "Masih bermasalah", blocks: [
        p("Keluar dari sesi demo lalu masuk lagi. Bila tampilan tetap aneh, muat ulang halaman. Sesi demo dan preferensi tampilan disimpan di browser Anda dan bisa dihapus lewat pengaturan situs di browser."),
      ] },
    ] },

  { slug: "batasan-integrasi", title: "Batasan integrasi", category: "Troubleshooting", status: "Belum tersedia",
    summary: "CampusOS belum terhubung ke SIM Kuliah, EdLink atau Google Classroom.",
    sections: [
      { id: "belum-terhubung", heading: "Yang belum terhubung", blocks: [
        list(
          "SIM Kuliah: jadwal, RPS, kontrak kuliah dan absensi memakai data contoh.",
          "EdLink: kelas dan tugas berlabel EdLink (demo) adalah data contoh.",
          "Google Classroom: tugas berlabel Classroom (demo) adalah data contoh.",
          "Catatan rilis di Changelog belum tersinkron dengan GitHub Releases.",
        ),
        warn("Jangan memasukkan kredensial asli", "CampusOS tidak meminta akun SIM, SIMPEG, EdLink atau Google. Halaman Masuk hanya menerima akun demo."),
      ] },
      { id: "tidak-dilakukan", heading: "Yang tidak dilakukan prototipe", blocks: [
        list(
          "Tidak mengirim absensi ke sistem kampus.",
          "Tidak mengunggah berkas tugas.",
          "Tidak menampilkan nilai, KRS atau data keuangan yang sebenarnya.",
          "Tidak mengirim data ke layanan AI.",
        ),
      ] },
      { id: "rencana", heading: "Rencana", blocks: [
        p("Cara integrasi resmi belum diputuskan. Perubahan akan dicatat di Changelog setelah tersedia."),
      ] },
    ] },
];

export const docBySlug = (s: string) => docs.find((d) => d.slug === s);

export function docText(d: DocArticle) {
  return [d.title, d.summary, ...d.sections.flatMap((s) => [s.heading, ...s.blocks.flatMap((b) => (b.type === "callout" ? [b.title, b.text] : "text" in b ? [b.text] : "items" in b ? b.items : []))])].join(" ").toLowerCase();
}
