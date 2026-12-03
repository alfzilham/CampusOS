enum ExploreGroup { kelasMerdeka, spada }

extension ExploreGroupLabel on ExploreGroup {
  String get label => switch (this) {
    ExploreGroup.kelasMerdeka => "Kelas Merdeka",
    ExploreGroup.spada => "SPADA",
  };

  String get description => switch (this) {
    ExploreGroup.kelasMerdeka => "Contoh kelas pengembangan di luar program studi.",
    ExploreGroup.spada => "Contoh kelas daring lintas kampus.",
  };
}

class ExploreCourse {
  const ExploreCourse({
    required this.id,
    required this.group,
    required this.title,
    required this.provider,
    required this.weeks,
  });

  final String id;
  final ExploreGroup group;
  final String title;
  final String provider;
  final int weeks;
}

const exploreDemoCourses = [
  ExploreCourse(
    id: "x1",
    group: ExploreGroup.kelasMerdeka,
    title: "Dasar Jaringan Komputer",
    provider: "Penyelenggara contoh",
    weeks: 6,
  ),
  ExploreCourse(
    id: "x2",
    group: ExploreGroup.kelasMerdeka,
    title: "Desain Antarmuka untuk Pemula",
    provider: "Penyelenggara contoh",
    weeks: 4,
  ),
  ExploreCourse(
    id: "x3",
    group: ExploreGroup.kelasMerdeka,
    title: "Statistika Terapan",
    provider: "Penyelenggara contoh",
    weeks: 8,
  ),
  ExploreCourse(
    id: "x4",
    group: ExploreGroup.spada,
    title: "Kalkulus Dasar (SPADA contoh)",
    provider: "Mitra contoh",
    weeks: 12,
  ),
  ExploreCourse(
    id: "x5",
    group: ExploreGroup.spada,
    title: "Bahasa Inggris Akademik (SPADA contoh)",
    provider: "Mitra contoh",
    weeks: 10,
  ),
];

class ExploreCatalogue {
  const ExploreCatalogue._();

  static List<ExploreCourse> search(String query) {
    final normalized = query.trim().toLowerCase();
    return exploreDemoCourses
        .where(
          (course) =>
              normalized.isEmpty ||
              course.title.toLowerCase().contains(normalized) ||
              course.provider.toLowerCase().contains(normalized),
        )
        .toList(growable: false);
  }
}
