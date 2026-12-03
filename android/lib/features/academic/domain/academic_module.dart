class AcademicModule {
  const AcademicModule({
    required this.slug,
    required this.title,
    required this.description,
    required this.icon,
  });

  final String slug;
  final String title;
  final String description;
  final String icon;

  factory AcademicModule.fromJson(Map<String, Object?> json) {
    final slug = _string(json, "slug");
    final title = _string(json, "title");
    final description = _string(json, "description");
    final icon = _string(json, "icon");
    if (!academicModuleSlugs.contains(slug) || !academicModuleIcons.contains(icon)) {
      throw const FormatException("Academic module does not match the OpenAPI enum values.");
    }
    return AcademicModule(slug: slug, title: title, description: description, icon: icon);
  }

  static String _string(Map<String, Object?> json, String key) {
    final value = json[key];
    if (value is! String || value.isEmpty) {
      throw FormatException("Academic module $key is invalid.");
    }
    return value;
  }
}

class AcademicModulePage {
  const AcademicModulePage({
    required this.items,
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
  });

  final List<AcademicModule> items;
  final int page;
  final int limit;
  final int total;
  final int totalPages;

  factory AcademicModulePage.fromEnvelope(Map<String, Object?> envelope) {
    final data = envelope["data"];
    final meta = envelope["meta"];
    if (data is! List || meta is! Map) {
      throw const FormatException("Academic module page envelope is invalid.");
    }
    final pagination = meta["pagination"];
    if (pagination is! Map) {
      throw const FormatException("Academic module pagination is missing.");
    }
    final values = pagination.map((key, value) => MapEntry(key.toString(), value));
    int number(String key) {
      final value = values[key];
      if (value is! int || value < 0) {
        throw FormatException("Academic module pagination $key is invalid.");
      }
      return value;
    }

    return AcademicModulePage(
      items: data.map((item) => AcademicModule.fromJson(_map(item))).toList(growable: false),
      page: number("page"),
      limit: number("limit"),
      total: number("total"),
      totalPages: number("totalPages"),
    );
  }

  static Map<String, Object?> _map(Object? item) {
    if (item is! Map) throw const FormatException("Academic module record is invalid.");
    return item.map((key, value) => MapEntry(key.toString(), value));
  }
}

const academicModuleSlugs = {
  "presensi-qr",
  "kartu-mahasiswa",
  "keuangan",
  "krs",
  "khs",
  "tugas-akhir",
  "konsultasi",
  "kalender-akademik",
};

const academicModuleIcons = {
  "QrCode",
  "IdCard",
  "Wallet",
  "ClipboardList",
  "FileText",
  "GraduationCap",
  "MessagesSquare",
  "CalendarRange",
};

final demoAcademicModules = [
  const AcademicModule(
    slug: "presensi-qr",
    title: "Presensi QR Code",
    description: "Pindai kode QR presensi di kelas.",
    icon: "QrCode",
  ),
  const AcademicModule(
    slug: "kartu-mahasiswa",
    title: "Kartu Mahasiswa",
    description: "Kartu identitas mahasiswa digital.",
    icon: "IdCard",
  ),
  const AcademicModule(
    slug: "keuangan",
    title: "Keuangan",
    description: "Tagihan dan status pembayaran kuliah.",
    icon: "Wallet",
  ),
  const AcademicModule(
    slug: "krs",
    title: "KRS",
    description: "Kartu Rencana Studi semester berjalan.",
    icon: "ClipboardList",
  ),
  const AcademicModule(
    slug: "khs",
    title: "KHS",
    description: "Kartu Hasil Studi per semester.",
    icon: "FileText",
  ),
  const AcademicModule(
    slug: "tugas-akhir",
    title: "Tugas Akhir",
    description: "Pengajuan dan bimbingan tugas akhir.",
    icon: "GraduationCap",
  ),
  const AcademicModule(
    slug: "konsultasi",
    title: "Konsultasi Akademik",
    description: "Jadwal konsultasi dengan dosen wali.",
    icon: "MessagesSquare",
  ),
  const AcademicModule(
    slug: "kalender-akademik",
    title: "Kalender Akademik",
    description: "Tanggal penting semester.",
    icon: "CalendarRange",
  ),
];
