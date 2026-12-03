enum MediaFileKind { pdf, document, image, presentation }

extension MediaFileKindDetails on MediaFileKind {
  String get label => switch (this) {
    MediaFileKind.pdf => "PDF",
    MediaFileKind.document => "Dokumen",
    MediaFileKind.image => "Gambar",
    MediaFileKind.presentation => "Presentasi",
  };
}

class MediaFile {
  const MediaFile({
    required this.id,
    required this.name,
    required this.kind,
    required this.size,
    required this.uploadedAt,
    required this.courseName,
  });

  final String id;
  final String name;
  final MediaFileKind kind;
  final String size;
  final DateTime uploadedAt;
  final String? courseName;
}

final demoMediaFiles = [
  MediaFile(
    id: "md1",
    name: "laporan-praktikum-4.pdf",
    kind: MediaFileKind.pdf,
    size: "860 KB",
    uploadedAt: DateTime(2026, 11, 21, 22, 10),
    courseName: "Pemrograman Dasar",
  ),
  MediaFile(
    id: "md2",
    name: "foto-papan-tulis.jpg",
    kind: MediaFileKind.image,
    size: "2,1 MB",
    uploadedAt: DateTime(2026, 11, 19, 10, 45),
    courseName: "Matematika Dasar",
  ),
  MediaFile(
    id: "md3",
    name: "presentasi-kelompok.pptx",
    kind: MediaFileKind.presentation,
    size: "4,8 MB",
    uploadedAt: DateTime(2026, 11, 12, 16, 30),
    courseName: "Pendidikan Kewarganegaraan",
  ),
  MediaFile(
    id: "md4",
    name: "catatan-logika.docx",
    kind: MediaFileKind.document,
    size: "96 KB",
    uploadedAt: DateTime(2026, 11, 8, 20),
    courseName: "Logika Informatika",
  ),
];
