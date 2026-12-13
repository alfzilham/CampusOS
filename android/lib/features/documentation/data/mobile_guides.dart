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
    title: "Masuk ke CampusOS",
    summary: "Gunakan akun kampus yang sudah terdaftar.",
    paragraphs: [
      "Masuk dengan CampusOS membuka halaman masuk di browser sistem. Aplikasi tidak pernah menerima atau menyimpan kata sandi Anda.",
      "Pendaftaran akun baru dan pemulihan kata sandi juga dilakukan di situs web CampusOS. Tautan pendaftaran hanya muncul jika pengelola kampus membukanya.",
      "Gunakan alamat email kampus yang terdaftar. Akun dengan peran khusus diberikan oleh pengelola, bukan dipilih sendiri.",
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
      "Data akun memerlukan koneksi dan mengikuti izin baca milik akun yang masuk.",
    ],
  ),
  MobileGuide(
    category: "Kelas dan tugas",
    title: "Kelas, tugas, dan lampiran",
    summary: "Baca kelas aktif, detail kelas, daftar tugas, dan detail tugas.",
    paragraphs: [
      "Aplikasi dapat membaca kelas, profil, dan tugas milik akun. Arsip kelas hanya bisa dibaca.",
      "Pengiriman tugas, komentar, lampiran, perubahan status, dan pendaftaran kelas belum tersedia sebagai tindakan di aplikasi Android.",
    ],
  ),
  MobileGuide(
    category: "Presensi",
    title: "Batasan absensi",
    summary: "Gunakan sistem resmi kampus untuk presensi.",
    paragraphs: [
      "Aplikasi Android belum mengirim presensi mahasiswa atau asisten ke sistem kampus.",
      "Gunakan sistem resmi kampus untuk presensi sampai fitur presensi aplikasi dirilis.",
    ],
  ),
  MobileGuide(
    category: "Peran",
    title: "Fitur Asisten lab",
    summary: "Menu pendampingan hanya untuk akun dengan peran Asisten lab.",
    paragraphs: [
      "Aplikasi memeriksa peran pada profil sebelum menampilkan menu asisten. Mahasiswa tidak dapat membuka halaman itu dengan mengetik alamatnya langsung.",
      "Data penugasan serta presensi asisten belum terhubung ke API server.",
    ],
  ),
  MobileGuide(
    category: "Fitur dan layanan",
    title: "Modul yang belum terhubung",
    summary: "Kenali batasan RPS, komunikasi, media, dan alat belajar.",
    paragraphs: [
      "RPS, kontrak kuliah, Jelajah, Obrolan, Media, berita, dan alat belajar menampilkan status belum tersedia sampai integrasinya disetujui.",
      "MyAcademic dapat membaca metadata modul yang tersedia, tetapi pintasan layanan kampus belum menjalankan tindakan resmi.",
      "Tautan sosial hanya akan ditampilkan setelah akun resmi diverifikasi.",
    ],
  ),
  MobileGuide(
    category: "Offline",
    title: "Saat tidak ada koneksi",
    summary: "Apa yang perlu dilakukan ketika data tidak dapat dimuat.",
    paragraphs: [
      "Data akun dan permintaan ke server memerlukan koneksi. Buka kembali layar atau gunakan tombol Coba lagi setelah jaringan pulih.",
      "Aplikasi tidak mengantrekan tindakan untuk dikirim otomatis. Panduan bawaan dapat dibaca tanpa menghubungi server.",
    ],
  ),
];
