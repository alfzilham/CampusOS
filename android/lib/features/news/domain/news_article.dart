class NewsArticle {
  const NewsArticle({
    required this.id,
    required this.title,
    required this.summary,
    required this.publishedAt,
    required this.paragraphs,
  });

  final String id;
  final String title;
  final String summary;
  final DateTime publishedAt;
  final List<String> paragraphs;

  static final demo = [
    NewsArticle(
      id: "b1",
      title: "Tips menyusun jadwal belajar mingguan",
      summary: "Cara sederhana membagi waktu antara kuliah, praktikum, dan tugas.",
      publishedAt: DateTime.utc(2026, 11, 28, 2),
      paragraphs: const [
        "Mulai dengan menuliskan semua jadwal tetap: kuliah, praktikum, dan kegiatan rutin.",
        "Sisihkan blok waktu 60–90 menit untuk tugas besar, dan tandai tenggat di kalender.",
        "Tinjau ulang jadwal setiap Minggu malam agar minggu berikutnya lebih tenang.",
      ],
    ),
    NewsArticle(
      id: "b2",
      title: "Mengenal literasi AI untuk mahasiswa",
      summary: "Gunakan alat AI sebagai pendamping belajar, bukan pengganti berpikir.",
      publishedAt: DateTime.utc(2026, 11, 24, 2),
      paragraphs: const [
        "Alat AI dapat membantu merangkum dan membuat latihan, tetapi hasilnya perlu diperiksa.",
        "Jangan memasukkan data pribadi atau materi yang tidak boleh dibagikan.",
        "Cantumkan penggunaan AI sesuai aturan dosen.",
      ],
    ),
  ];
}
