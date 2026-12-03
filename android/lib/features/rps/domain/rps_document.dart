class RpsTerm {
  const RpsTerm({required this.id, required this.label, required this.active});

  final String id;
  final String label;
  final bool active;
}

class RpsDocument {
  const RpsDocument({
    required this.id,
    required this.code,
    required this.title,
    required this.termId,
    required this.sks,
    this.sampleFileName,
  });

  final String id;
  final String code;
  final String title;
  final String termId;
  final int sks;
  final String? sampleFileName;
}

const rpsDemoTerms = [
  RpsTerm(id: "2026-1", label: "2026/2027 Ganjil", active: true),
  RpsTerm(id: "2025-2", label: "2025/2026 Genap", active: false),
];

const rpsDemoDocuments = [
  RpsDocument(
    id: "r1",
    code: "IF101",
    title: "Pemrograman Dasar",
    termId: "2026-1",
    sks: 3,
    sampleFileName: "RPS-IF101-contoh.pdf",
  ),
  RpsDocument(
    id: "r2",
    code: "IF103",
    title: "Logika Digital",
    termId: "2026-1",
    sks: 3,
    sampleFileName: "RPS-IF103-contoh.pdf",
  ),
  RpsDocument(
    id: "r3",
    code: "MA101",
    title: "Matematika Dasar I",
    termId: "2026-1",
    sks: 3,
  ),
  RpsDocument(
    id: "r4",
    code: "UK102",
    title: "Pendidikan Kewarganegaraan",
    termId: "2026-1",
    sks: 2,
    sampleFileName: "RPS-UK102-contoh.pdf",
  ),
  RpsDocument(
    id: "r5",
    code: "IF105",
    title: "Pengantar Rekayasa Perangkat Lunak",
    termId: "2026-1",
    sks: 2,
  ),
  RpsDocument(
    id: "r6",
    code: "FI101",
    title: "Fisika Dasar I",
    termId: "2026-1",
    sks: 3,
    sampleFileName: "RPS-FI101-contoh.pdf",
  ),
  RpsDocument(
    id: "r7",
    code: "IF107",
    title: "Sistem Digital Lanjut dengan Judul Panjang untuk Uji Pembungkusan Teks",
    termId: "2026-1",
    sks: 3,
  ),
  RpsDocument(
    id: "r8",
    code: "BI101",
    title: "Bahasa Indonesia Akademik",
    termId: "2026-1",
    sks: 2,
    sampleFileName: "RPS-BI101-contoh.pdf",
  ),
  RpsDocument(
    id: "r9",
    code: "IF099",
    title: "Pengantar Teknologi Informasi",
    termId: "2025-2",
    sks: 2,
    sampleFileName: "RPS-IF099-contoh.pdf",
  ),
];
