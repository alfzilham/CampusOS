enum ChangeCategory { fitur, akses, batasan }

class MobileChange {
  const MobileChange({
    required this.category,
    required this.title,
    required this.description,
  });

  final ChangeCategory category;
  final String title;
  final String description;

  String get searchText => "${category.label} $title $description".toLowerCase();
}

extension ChangeCategoryLabel on ChangeCategory {
  String get label => switch (this) {
    ChangeCategory.fitur => "Fitur",
    ChangeCategory.akses => "Akses",
    ChangeCategory.batasan => "Batasan",
  };
}

const mobileChanges = [
  MobileChange(
    category: ChangeCategory.fitur,
    title: "Ruang akademik dalam satu aplikasi",
    description: "Lihat jadwal, kalender, kelas, tugas, dan notifikasi dari beranda CampusOS.",
  ),
  MobileChange(
    category: ChangeCategory.fitur,
    title: "Panduan dan catatan tersedia offline",
    description: "Dokumentasi fitur dan catatan perubahan tersimpan di aplikasi sehingga dapat dibaca tanpa koneksi.",
  ),
  MobileChange(
    category: ChangeCategory.akses,
    title: "Tampilan mengikuti peran akun",
    description: "Menu Asisten lab muncul untuk peran yang sesuai. Contoh demo menggunakan data fiktif dan diberi label.",
  ),
  MobileChange(
    category: ChangeCategory.batasan,
    title: "Tindakan akademik resmi belum tersedia",
    description: "Presensi, pengumpulan tugas, dan integrasi modul kampus belum mengirim perubahan ke sistem resmi.",
  ),
  MobileChange(
    category: ChangeCategory.batasan,
    title: "Catatan ini belum terhubung ke GitHub Releases",
    description: "Daftar perubahan adalah catatan prototipe yang dibundel bersama aplikasi; rilis resmi bisa berbeda.",
  ),
];
