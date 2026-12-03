class HelpFaq {
  const HelpFaq({required this.question, required this.answer});

  final String question;
  final String answer;

  String get searchText => "$question $answer".toLowerCase();
}

const helpFaqs = [
  HelpFaq(
    question: "Apakah CampusOS aplikasi resmi kampus?",
    answer: "Bukan. CampusOS adalah prototipe independen. Data contoh tidak terhubung ke SIM Kuliah, EdLink, atau Google Classroom.",
  ),
  HelpFaq(
    question: "Apakah absensi di CampusOS tercatat resmi?",
    answer:
        "Tidak. Absensi di prototipe hanya simulasi. Untuk presensi resmi, gunakan sistem kampus.",
  ),
  HelpFaq(
    question: "Bagaimana cara memasang aplikasi di ponsel?",
    answer: "Di Android, buka menu browser lalu pilih Instal aplikasi. Bantuan ini fokus pada aplikasi Android.",
  ),
  HelpFaq(
    question: "Apakah aplikasi bisa dibuka tanpa internet?",
    answer: "Panduan ini tersedia offline. Data akun dan permintaan server memerlukan koneksi; tindakan resmi belum tersedia.",
  ),
  HelpFaq(
    question: "Data apa saja yang disimpan?",
    answer: "Preferensi tampilan disimpan di perangkat. Token sesi server berada di penyimpanan aman Android. Mode demo tidak memakai kata sandi.",
  ),
];

const helpFeedbackCategories = [
  "Ada yang tidak berfungsi",
  "Usulan fitur",
  "Data terlihat salah",
  "Lainnya",
];
