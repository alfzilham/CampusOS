class MobileGuide {
  const MobileGuide({
    required this.category,
    required this.title,
    required this.summary,
    required this.paragraphs,
  });

  final String category;
  final String title;
  final String summary;
  final List<String> paragraphs;

  String get searchText => "$category $title $summary ${paragraphs.join(" ")}".toLowerCase();
}

const mobileGuides = [
  MobileGuide(
    category: "Mulai",
    title: "Masuk dan mode demo",
    summary: "Pilih jalur masuk sesuai akun yang disiapkan.",
    paragraphs: [
      "Masuk dengan CampusOS memakai browser sistem dan akun yang sudah disiapkan pengelola. Jika hanya ingin mencoba, pilih Mahasiswa Demo atau Asisten Demo di halaman masuk.",
      "Semua catatan demo dibuat fiktif. Demo Asisten lab membuka menu tambahan, sedangkan demo mahasiswa tidak memiliki akses ke menu tersebut.",
      "Jangan gunakan kata sandi atau akun sistem kampus pada mode demo. Demo tidak mengirim tindakan akademik resmi.",
    ],
  ),
  MobileGuide(
    category: "Navigasi",
    title: "Berpindah antarbagian",
    summary: "Gunakan lima tab bawah dan menu Lainnya.",
    paragraphs: [
      "Tab bawah berisi Beranda, Jadwal, Kelas, Tugas, dan Lainnya. Kalender, berita, profil, pengaturan, dan panduan ada di Lainnya.",
      "Tombol kembali di kiri atas membawa Anda ke halaman sebelumnya. Tab bawah tetap tersedia saat membuka halaman detail.",
    ],
  ),
  MobileGuide(
    category: "Akademik",
    title: "Jadwal dan kalender",
    summary: "Lihat agenda harian, semester, dan tanggal.",
    paragraphs: [
      "Jadwal menampilkan mata kuliah harian atau daftar mata kuliah semester. Kalender menyatukan acara jadwal dan tenggat tugas yang tersedia untuk akun.",
      "Data akun memerlukan koneksi dan mengikuti izin baca milik akun yang masuk. Mode demo menggunakan agenda fiktif.",
    ],
  ),
  MobileGuide(
    category: "Kelas dan tugas",
    title: "Kelas, tugas, dan lampiran",
    summary: "Baca kelas aktif, detail kelas, daftar tugas, dan detail tugas.",
    paragraphs: [
      "Mode server dapat membaca kelas, profil, dan tugas milik akun. Arsip kelas hanya bisa dibaca.",
      "Pengiriman tugas, komentar, lampiran, perubahan status, dan pendaftaran kelas belum tersedia sebagai tindakan server di aplikasi Android.",
      "Contoh kelas dan tugas pada mode demo adalah data fiktif dan tidak mengubah catatan kampus.",
    ],
  ),
  MobileGuide(
    category: "Presensi",
    title: "Batasan absensi",
    summary: "Bedakan status contoh dengan presensi resmi.",
    paragraphs: [
      "Riwayat kehadiran yang terlihat di demo hanyalah simulasi. Aplikasi Android belum mengirim presensi mahasiswa atau asisten ke sistem kampus.",
      "Gunakan sistem resmi kampus untuk presensi. API riwayat dan tindakan absensi belum tersedia untuk aplikasi ini.",
    ],
  ),
  MobileGuide(
    category: "Peran",
    title: "Fitur Asisten lab",
    summary: "Menu pendampingan hanya untuk akun dengan peran Asisten lab.",
    paragraphs: [
      "Aplikasi memeriksa peran pada profil sebelum menampilkan jadwal atau ringkasan absensi asisten. Mahasiswa tidak dapat membuka halaman itu dengan mengetik alamatnya langsung.",
      "Jadwal dan ringkasan pada Asisten Demo menggunakan data fiktif dan hanya-baca. Data penugasan serta presensi asisten belum terhubung ke API server.",
    ],
  ),
  MobileGuide(
    category: "Fitur dan layanan",
    title: "Modul yang masih berupa contoh",
    summary: "Kenali batasan RPS, komunikasi, media, dan alat belajar.",
    paragraphs: [
      "RPS, kontrak kuliah, Jelajah, Obrolan, Media, berita, dan alat belajar memakai contoh atau placeholder saat integrasi resmi belum tersedia.",
      "MyAcademic dapat membaca metadata modul yang tersedia, tetapi pintasan layanan kampus belum menjalankan tindakan resmi. Alat belajar hanya pratinjau statis; AI dan unggah materi tidak aktif.",
      "Tautan sosial hanya akan ditampilkan setelah akun resmi diverifikasi. Berkas contoh tidak diunduh atau diunggah ke server.",
    ],
  ),
  MobileGuide(
    category: "Offline",
    title: "Saat tidak ada koneksi",
    summary: "Apa yang perlu dilakukan ketika data tidak dapat dimuat.",
    paragraphs: [
      "Data akun dan permintaan ke server memerlukan koneksi. Buka kembali layar atau gunakan tombol Coba lagi setelah jaringan pulih.",
      "Aplikasi tidak mengantrekan tindakan untuk dikirim otomatis. Mode demo dan panduan bawaan dapat dibaca tanpa menghubungi server.",
    ],
  ),
];
