import "../domain/study_tool.dart";

const studyTools = [
  StudyTool(
    id: "bantu",
    title: "Bantu belajar",
    description: "Contoh tanya jawab materi Logika Digital.",
    icon: "Sparkles",
    kind: StudyToolKind.help,
  ),
  StudyTool(
    id: "kuis",
    title: "Kuis",
    description: "Latihan singkat tentang gerbang logika.",
    icon: "ListChecks",
    kind: StudyToolKind.quiz,
  ),
  StudyTool(
    id: "flashcard",
    title: "Flashcard",
    description: "Kartu hafalan istilah penting.",
    icon: "Layers",
    kind: StudyToolKind.flashcards,
  ),
  StudyTool(
    id: "panduan",
    title: "Panduan belajar",
    description: "Ringkasan terstruktur per bab.",
    icon: "BookOpen",
    kind: StudyToolKind.guide,
  ),
  StudyTool(
    id: "gambar",
    title: "Buat gambar",
    description: "Pratinjau ilustrasi untuk catatan.",
    icon: "Image",
    kind: StudyToolKind.image,
  ),
  StudyTool(
    id: "notebook",
    title: "Notebook kelas",
    description: "Contoh kumpulan catatan kelas.",
    icon: "NotebookPen",
    kind: StudyToolKind.notebook,
  ),
];

const studyFlashcards = [
  StudyFlashcard(
    front: "Gerbang AND",
    back: "Keluaran 1 hanya jika semua masukan bernilai 1.",
  ),
  StudyFlashcard(
    front: "Gerbang XOR",
    back: "Keluaran 1 jika jumlah masukan bernilai 1 ganjil.",
  ),
  StudyFlashcard(
    front: "Hukum De Morgan",
    back: "NOT (A AND B) sama dengan (NOT A) OR (NOT B).",
  ),
];

const studyQuiz = [
  StudyQuizQuestion(
    prompt: "Berapa keluaran gerbang NAND jika A = 1 dan B = 1?",
    options: ["0", "1"],
    answer: "0",
    explanation: "NAND adalah kebalikan AND. 1 AND 1 = 1, jadi NAND = 0.",
  ),
  StudyQuizQuestion(
    prompt: "Gerbang mana yang keluarannya 1 hanya jika kedua masukan berbeda?",
    options: ["OR", "XOR", "NOR"],
    answer: "XOR",
    explanation: "XOR bernilai 1 ketika masukannya berbeda.",
  ),
];

const studyGuideChapters = [
  "Bab 1. Sistem bilangan biner dan heksadesimal",
  "Bab 2. Gerbang logika dasar dan tabel kebenaran",
  "Bab 3. Aljabar Boolean dan Hukum De Morgan",
  "Bab 4. Penyederhanaan dengan peta Karnaugh",
  "Bab 5. Rangkaian kombinasional: penjumlah dan multiplekser",
];

const studyNotebookNotes = [
  "Catatan pertemuan 12: peta Karnaugh",
  "Ringkasan praktikum 5",
  "Daftar istilah penting",
];
