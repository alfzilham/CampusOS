class ContractTerm {
  const ContractTerm({required this.id, required this.label, required this.active});

  final String id;
  final String label;
  final bool active;
}

class CourseContract {
  const CourseContract({
    required this.id,
    required this.code,
    required this.title,
    required this.termId,
    required this.sks,
  });

  final String id;
  final String code;
  final String title;
  final String termId;
  final int sks;
}

const contractTerms = [
  ContractTerm(id: "2026-1", label: "2026/2027 Ganjil", active: true),
  ContractTerm(id: "2025-2", label: "2025/2026 Genap", active: false),
];

const contractDemoCourses = [
  CourseContract(id: "k1", code: "IF101", title: "Pemrograman Dasar", termId: "2026-1", sks: 3),
  CourseContract(id: "k2", code: "IF103", title: "Logika Digital", termId: "2026-1", sks: 3),
  CourseContract(id: "k3", code: "MA101", title: "Matematika Dasar I", termId: "2026-1", sks: 3),
  CourseContract(
    id: "k4",
    code: "UK102",
    title: "Pendidikan Kewarganegaraan",
    termId: "2026-1",
    sks: 2,
  ),
  CourseContract(
    id: "k5",
    code: "IF105",
    title: "Pengantar Rekayasa Perangkat Lunak",
    termId: "2026-1",
    sks: 2,
  ),
  CourseContract(id: "k6", code: "FI101", title: "Fisika Dasar I", termId: "2026-1", sks: 3),
  CourseContract(
    id: "k8",
    code: "BI101",
    title: "Bahasa Indonesia Akademik",
    termId: "2026-1",
    sks: 2,
  ),
  CourseContract(
    id: "k9",
    code: "IF099",
    title: "Pengantar Teknologi Informasi",
    termId: "2025-2",
    sks: 2,
  ),
];

const contractDetailFields = [
  "Dosen pengampu",
  "Deskripsi mata kuliah",
  "Capaian pembelajaran",
  "Komponen penilaian",
  "Rencana pertemuan",
];

class ContractCatalogue {
  const ContractCatalogue._();

  static List<CourseContract> search({required String termId, required String query}) {
    final normalized = query.trim().toLowerCase();
    return contractDemoCourses
        .where((course) => course.termId == termId)
        .where(
          (course) =>
              normalized.isEmpty ||
              course.code.toLowerCase().contains(normalized) ||
              course.title.toLowerCase().contains(normalized),
        )
        .toList(growable: false);
  }
}
