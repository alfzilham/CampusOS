// Single source of synthetic demo data (PROTOTYPE §3). Every name, ID and course here is fictional;
// nothing comes from the reference screenshots. Pages read from here, never hard-code their own copies.
import { at } from "./format";

export type Role = "student" | "student-assistant";

export interface User {
  id: string;
  displayName: string;
  initials: string;
  idLabel: string; // demo NIM
  programme: string;
  email: string;
  role: Role;
}

export const users: Record<Role, User> = {
  student: {
    id: "u-demo", displayName: "Mahasiswa Demo", initials: "MD", idLabel: "NIM 0000000001 (demo)",
    programme: "Teknik Komputer · Angkatan 2026", email: "mahasiswa.demo@contoh.id", role: "student",
  },
  "student-assistant": {
    id: "u-demo-asisten", displayName: "Asisten Demo", initials: "AD", idLabel: "NIM 0000000002 (demo)",
    programme: "Teknik Komputer · Angkatan 2024", email: "asisten.demo@contoh.id", role: "student-assistant",
  },
};

export interface Term { id: string; label: string; active: boolean }
export const terms: Term[] = [
  { id: "2026-1", label: "2026/2027 Ganjil", active: true },
  { id: "2025-2", label: "2025/2026 Genap", active: false },
  { id: "2025-1", label: "2025/2026 Ganjil", active: false },
];

export type CourseKind = "akademik" | "umum";
export interface Course {
  id: string;
  code: string;
  title: string;
  termId: string;
  kind: CourseKind;
  section: string;
  sks: number;
  instructor?: string;
  method?: string;
  room?: string;
  archived: boolean;
  /** Attendance summary is only shown where the source would provide it. */
  attendance?: { total: number; held: number; hadir: number; sakit: number; izin: number; alpa: number };
  color: "green" | "yellow" | "info" | "forest";
  source: "SIM Kuliah (demo)" | "EdLink (demo)" | "Classroom (demo)";
}

export const courses: Course[] = [
  { id: "if101", code: "IF101", title: "Pemrograman Dasar", termId: "2026-1", kind: "akademik", section: "A", sks: 3,
    instructor: "Dosen Demo 1", method: "Tatap muka", room: "Ruang 2.04", archived: false, color: "green", source: "SIM Kuliah (demo)",
    attendance: { total: 16, held: 13, hadir: 12, sakit: 0, izin: 1, alpa: 0 } },
  { id: "if103", code: "IF103", title: "Logika Digital", termId: "2026-1", kind: "akademik", section: "B", sks: 3,
    instructor: "Dosen Demo 2", method: "Tatap muka", room: "Lab Komputer 1", archived: false, color: "info", source: "SIM Kuliah (demo)",
    attendance: { total: 16, held: 13, hadir: 11, sakit: 1, izin: 0, alpa: 1 } },
  { id: "ma101", code: "MA101", title: "Matematika Dasar I", termId: "2026-1", kind: "akademik", section: "C", sks: 3,
    instructor: "Dosen Demo 3", method: "Hybrid", room: "Ruang 3.11", archived: false, color: "yellow", source: "EdLink (demo)",
    attendance: { total: 16, held: 12, hadir: 12, sakit: 0, izin: 0, alpa: 0 } },
  { id: "uk102", code: "UK102", title: "Pendidikan Kewarganegaraan", termId: "2026-1", kind: "umum", section: "D", sks: 2,
    instructor: "Dosen Demo 4", method: "Daring", archived: false, color: "forest", source: "EdLink (demo)",
    attendance: { total: 14, held: 12, hadir: 11, sakit: 0, izin: 1, alpa: 0 } },
  { id: "if099", code: "IF099", title: "Pengantar Teknologi Informasi", termId: "2025-2", kind: "akademik", section: "A", sks: 2,
    instructor: "Dosen Demo 5", method: "Tatap muka", archived: true, color: "green", source: "Classroom (demo)" },
];

export const courseById = (id: string) => courses.find((c) => c.id === id);

export type EventKind = "kuliah" | "praktikum" | "tugas";
export interface ScheduleEvent {
  id: string;
  courseId: string;
  title: string;
  kind: EventKind;
  startsAt: Date;
  endsAt?: Date;
  room?: string;
  source: Course["source"];
  lastUpdatedAt: Date;
  taskId?: string;
}

const updated = at("2026-11-30", "07:45");
// Week of Senin 30 Nov – Minggu 6 Des 2026. Today has 2 sessions; Selasa 1 Des is deliberately empty.
export const events: ScheduleEvent[] = [
  { id: "e1", courseId: "if101", title: "Pemrograman Dasar", kind: "kuliah", startsAt: at("2026-11-30", "08:00"), endsAt: at("2026-11-30", "09:40"), room: "Ruang 2.04", source: "SIM Kuliah (demo)", lastUpdatedAt: updated },
  { id: "e2", courseId: "if103", title: "Praktikum Logika Digital", kind: "praktikum", startsAt: at("2026-11-30", "13:30"), endsAt: at("2026-11-30", "15:10"), room: "Lab Komputer 1", source: "SIM Kuliah (demo)", lastUpdatedAt: updated },
  { id: "e3", courseId: "ma101", title: "Matematika Dasar I", kind: "kuliah", startsAt: at("2026-12-02", "10:00"), endsAt: at("2026-12-02", "11:40"), room: "Ruang 3.11", source: "EdLink (demo)", lastUpdatedAt: updated },
  { id: "e4", courseId: "if103", title: "Logika Digital", kind: "kuliah", startsAt: at("2026-12-02", "10:00"), endsAt: at("2026-12-02", "11:40"), room: "Ruang 2.10", source: "SIM Kuliah (demo)", lastUpdatedAt: updated },
  { id: "e5", courseId: "uk102", title: "Pendidikan Kewarganegaraan", kind: "kuliah", startsAt: at("2026-12-03", "16:00"), endsAt: at("2026-12-03", "17:40"), source: "EdLink (demo)", lastUpdatedAt: updated },
  { id: "e6", courseId: "if101", title: "Pemrograman Dasar", kind: "kuliah", startsAt: at("2026-12-04", "08:00"), endsAt: at("2026-12-04", "09:40"), room: "Ruang 2.04", source: "SIM Kuliah (demo)", lastUpdatedAt: updated },
  { id: "e7", courseId: "if101", title: "Tenggat: Laporan Praktikum 5", kind: "tugas", startsAt: at("2026-12-02", "23:59"), source: "Classroom (demo)", lastUpdatedAt: updated, taskId: "t1" },
  { id: "e8", courseId: "ma101", title: "Tenggat: Latihan Integral", kind: "tugas", startsAt: at("2026-12-04", "23:59"), source: "Classroom (demo)", lastUpdatedAt: updated, taskId: "t2" },
  { id: "e9", courseId: "if103", title: "Tenggat: Rangkaian Kombinasional", kind: "tugas", startsAt: at("2026-12-07", "12:00"), source: "Classroom (demo)", lastUpdatedAt: updated, taskId: "t3" },
];

export type TaskStatus = "assigned" | "not-submitted" | "done";
export interface Attachment { id: string; name: string; kind: "pdf" | "doc" | "link" | "image" | "slide"; size?: string; href?: string }
export interface Comment { id: string; author: string; initials: string; body: string; at: Date }
export interface Task {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  category: string;
  points?: number;
  postedAt: Date;
  dueAt: Date | null;
  status: TaskStatus;
  /** Demo rule: after the deadline, submissions are blocked (server rule BELUM DIPUTUSKAN). */
  allowLate: boolean;
  attachments: Attachment[];
  classComments: Comment[];
  privateComments: Comment[];
  source: Course["source"];
}

export const tasks: Task[] = [
  { id: "t1", courseId: "if101", title: "Laporan Praktikum 5: Perulangan", category: "Tugas", points: 100,
    postedAt: at("2026-11-25", "10:12"), dueAt: at("2026-12-02", "23:59"), status: "assigned", allowLate: false,
    instructions: "Kerjakan latihan perulangan for dan while pada modul 5. Unggah laporan dalam format PDF berisi kode, tangkapan layar keluaran dan penjelasan singkat setiap soal.",
    attachments: [{ id: "a1", name: "Modul 5 - Perulangan.pdf", kind: "pdf", size: "1,2 MB" }, { id: "a2", name: "Template laporan.docx", kind: "doc", size: "48 KB" }],
    classComments: [{ id: "c1", author: "Teman Demo 2", initials: "T2", body: "Apakah soal nomor 4 boleh memakai do-while?", at: at("2026-11-27", "19:03") }, { id: "c2", author: "Dosen Demo 1", initials: "D1", body: "Boleh, jelaskan alasannya di laporan.", at: at("2026-11-28", "08:15") }],
    privateComments: [], source: "Classroom (demo)" },
  { id: "t2", courseId: "ma101", title: "Latihan Integral Tak Tentu", category: "Latihan", points: 50,
    postedAt: at("2026-11-27", "09:00"), dueAt: at("2026-12-04", "23:59"), status: "assigned", allowLate: true,
    instructions: "Selesaikan 10 soal integral pada lembar latihan. Tulis langkah pengerjaan dengan rapi; foto atau pindai jawaban menjadi satu berkas.",
    attachments: [{ id: "a3", name: "Lembar latihan 7.pdf", kind: "pdf", size: "320 KB" }],
    classComments: [], privateComments: [], source: "Classroom (demo)" },
  { id: "t3", courseId: "if103", title: "Rancang Rangkaian Kombinasional", category: "Proyek kecil", points: 100,
    postedAt: at("2026-11-29", "14:20"), dueAt: at("2026-12-07", "12:00"), status: "assigned", allowLate: false,
    instructions: "Rancang rangkaian penjumlah 2-bit menggunakan gerbang dasar. Sertakan tabel kebenaran, persamaan Boolean dan hasil simulasi.",
    attachments: [{ id: "a4", name: "Panduan simulator (tautan)", kind: "link", href: "#" }],
    classComments: [], privateComments: [], source: "Classroom (demo)" },
  { id: "t4", courseId: "uk102", title: "Esai Refleksi Nilai Kebangsaan", category: "Esai", points: 100,
    postedAt: at("2026-11-30", "07:00"), dueAt: at("2026-12-11", "23:59"), status: "assigned", allowLate: true,
    instructions: "Tulis esai 600–800 kata tentang penerapan nilai kebangsaan di lingkungan kampus.",
    attachments: [], classComments: [], privateComments: [], source: "EdLink (demo)" },
  { id: "t5", courseId: "if101", title: "Kuis Mandiri Variabel dan Tipe Data", category: "Kuis",
    postedAt: at("2026-11-10", "10:00"), dueAt: at("2026-11-28", "23:59"), status: "not-submitted", allowLate: false,
    instructions: "Kerjakan kuis mandiri 15 soal pilihan ganda melalui tautan yang dibagikan dosen.",
    attachments: [{ id: "a5", name: "Tautan kuis (contoh)", kind: "link", href: "#" }],
    classComments: [], privateComments: [{ id: "p1", author: "Mahasiswa Demo", initials: "MD", body: "Pak, tautan kuis sempat tidak bisa dibuka kemarin malam.", at: at("2026-11-29", "08:02") }], source: "Classroom (demo)" },
  { id: "t6", courseId: "ma101", title: "Bacaan Pendahuluan Limit", category: "Bacaan",
    postedAt: at("2026-11-01", "10:00"), dueAt: null, status: "assigned", allowLate: true,
    instructions: "Baca bab 2 buku ajar sebelum pertemuan berikutnya. Tidak ada berkas yang perlu diserahkan.",
    attachments: [{ id: "a6", name: "Bab 2 - Limit.pdf", kind: "pdf", size: "2,4 MB" }], classComments: [], privateComments: [], source: "Classroom (demo)" },
  { id: "t7", courseId: "if103", title: "Tabel Kebenaran Gerbang Dasar", category: "Tugas", points: 30,
    postedAt: at("2026-11-12", "10:00"), dueAt: at("2026-11-19", "23:59"), status: "done", allowLate: false,
    instructions: "Lengkapi tabel kebenaran untuk gerbang AND, OR, NOT, NAND, NOR dan XOR.",
    attachments: [{ id: "a7", name: "tabel-kebenaran.pdf", kind: "pdf", size: "210 KB" }], classComments: [], privateComments: [], source: "Classroom (demo)" },
  { id: "t8", courseId: "if101", title: "Instalasi Lingkungan Pemrograman", category: "Tugas", points: 20,
    postedAt: at("2026-11-03", "10:00"), dueAt: at("2026-11-10", "23:59"), status: "done", allowLate: false,
    instructions: "Pasang editor kode dan compiler, lalu unggah tangkapan layar program Halo Dunia.",
    attachments: [], classComments: [], privateComments: [], source: "Classroom (demo)" },
];

export const taskById = (id: string) => tasks.find((t) => t.id === id);

export interface Participant { id: string; name: string; initials: string; idLabel: string }
// Fictional people only (PROMPT §7: never real screenshot identities).
export const participants: Participant[] = [
  { id: "p1", name: "Mahasiswa Demo", initials: "MD", idLabel: "0000000001" },
  { id: "p2", name: "Teman Demo 2", initials: "T2", idLabel: "0000000002" },
  { id: "p3", name: "Teman Demo 3 dengan Nama yang Cukup Panjang untuk Menguji Baris", initials: "T3", idLabel: "0000000003" },
  { id: "p4", name: "Teman Demo 4", initials: "T4", idLabel: "0000000004" },
  { id: "p5", name: "Teman Demo 5", initials: "T5", idLabel: "0000000005" },
  { id: "p6", name: "Teman Demo 6", initials: "T6", idLabel: "0000000006" },
];

export type PresenceState = "hadir" | "sakit" | "izin" | "alpa" | "belum";
export interface Session { no: number; date: Date; topic: string; state: PresenceState }
export function sessionsFor(courseId: string): Session[] {
  const c = courseById(courseId);
  if (!c?.attendance) return [];
  const base = at("2026-09-07", "08:00");
  const states: PresenceState[] = ["hadir", "hadir", "hadir", "izin", "hadir", "hadir", "hadir", "hadir", "hadir", "hadir", "hadir", "hadir", "hadir"];
  return Array.from({ length: c.attendance.total }, (_, i) => ({
    no: i + 1,
    date: new Date(base.getTime() + i * 7 * 86_400_000),
    topic: `Pertemuan ${i + 1}: materi contoh`,
    state: i < c.attendance!.held ? states[i % states.length] : "belum",
  }));
}

// Attendance windows on the demo clock (09.20): IF101 is open until 09.40; the lab later today is not yet open.
export type AttendanceState = "not-yet" | "eligible" | "submitting" | "recorded" | "rejected" | "expired" | "offline";
export interface AttendanceWindow { courseId: string; eventId: string; context: "student" | "assistant"; openAt: Date; closeAt: Date }
export const attendanceWindows: AttendanceWindow[] = [
  { courseId: "if101", eventId: "e1", context: "student", openAt: at("2026-11-30", "08:00"), closeAt: at("2026-11-30", "09:40") },
  { courseId: "if103", eventId: "e2", context: "assistant", openAt: at("2026-11-30", "13:30"), closeAt: at("2026-11-30", "15:10") },
];

export interface DocRow { id: string; code: string; title: string; termId: string; sks: number; file?: string }
export const rpsRows: DocRow[] = [
  { id: "r1", code: "IF101", title: "Pemrograman Dasar", termId: "2026-1", sks: 3, file: "RPS-IF101-contoh.pdf" },
  { id: "r2", code: "IF103", title: "Logika Digital", termId: "2026-1", sks: 3, file: "RPS-IF103-contoh.pdf" },
  { id: "r3", code: "MA101", title: "Matematika Dasar I", termId: "2026-1", sks: 3 },
  { id: "r4", code: "UK102", title: "Pendidikan Kewarganegaraan", termId: "2026-1", sks: 2, file: "RPS-UK102-contoh.pdf" },
  { id: "r5", code: "IF105", title: "Pengantar Rekayasa Perangkat Lunak", termId: "2026-1", sks: 2 },
  { id: "r6", code: "FI101", title: "Fisika Dasar I", termId: "2026-1", sks: 3, file: "RPS-FI101-contoh.pdf" },
  { id: "r7", code: "IF107", title: "Sistem Digital Lanjut dengan Judul Panjang untuk Uji Pembungkusan Teks", termId: "2026-1", sks: 3 },
  { id: "r8", code: "BI101", title: "Bahasa Indonesia Akademik", termId: "2026-1", sks: 2, file: "RPS-BI101-contoh.pdf" },
  { id: "r9", code: "IF099", title: "Pengantar Teknologi Informasi", termId: "2025-2", sks: 2, file: "RPS-IF099-contoh.pdf" },
];
// Kontrak kuliah: only course metadata was visible in the reference; contract details are not claimed.
export const contractRows: DocRow[] = rpsRows.filter((r) => r.id !== "r7").map((r) => ({ ...r, id: "k" + r.id.slice(1), file: undefined }));

export type AssistantPresence = "tidak-masuk" | "belum-masuk" | "masuk";
export interface AssistantRow { id: string; code: string; title: string; meetings: { no: number; state: AssistantPresence }[]; termId: string }
export const assistantRows: AssistantRow[] = [
  { id: "l1", code: "IF103P", title: "Praktikum Logika Digital", termId: "2026-1",
    meetings: [1, 2, 3, 4, 5, 6, 7, 8].map((no) => ({ no, state: no <= 6 ? "masuk" : no === 7 ? "tidak-masuk" : "belum-masuk" })) },
  { id: "l2", code: "IF101P", title: "Praktikum Pemrograman Dasar", termId: "2026-1",
    meetings: [1, 2, 3, 4, 5, 6, 7, 8].map((no) => ({ no, state: no <= 5 ? "masuk" : "belum-masuk" })) },
];

export interface Release { version: string; title: string; publishedAt: Date; prerelease: boolean; categories: { name: "Ditambahkan" | "Diubah" | "Diperbaiki" | "Aksesibilitas"; items: string[] }[]; sourceUrl?: string }
// Demo release data (PROMPT §8): labelled "Data contoh", no real sync.
export const releases: Release[] = [
  { version: "0.2.0", title: "Kalender mingguan dan absensi demo", publishedAt: at("2026-11-29", "20:00"), prerelease: true,
    categories: [
      { name: "Ditambahkan", items: ["Kalender mingguan dengan filter jenis acara.", "Panel status absensi dengan petunjuk pembaruan."] },
      { name: "Aksesibilitas", items: ["Fokus keyboard terlihat di semua kontrol.", "Navigasi bawah memakai aria-current."] },
    ] },
  { version: "0.1.0", title: "Rilis awal prototipe", publishedAt: at("2026-11-20", "20:00"), prerelease: false,
    categories: [
      { name: "Ditambahkan", items: ["Beranda dengan jadwal hari ini dan tugas terdekat.", "Daftar kelas dan detail tugas."] },
      { name: "Diperbaiki", items: ["Judul panjang tidak lagi terpotong di kartu kelas."] },
    ] },
];

export interface Conversation { id: string; name: string; initials: string; preview: string; at: Date; unread: number; messages: { id: string; mine: boolean; body: string; at: Date; unsent?: boolean }[] }
export const conversations: Conversation[] = [
  { id: "ch1", name: "Teman Demo 2", initials: "T2", preview: "Nanti praktikum bawa laptop masing-masing ya", at: at("2026-11-30", "08:47"), unread: 2,
    messages: [
      { id: "m1", mine: false, body: "Sudah lihat tugas laporan praktikum 5?", at: at("2026-11-30", "08:40") },
      { id: "m2", mine: true, body: "Sudah, tenggatnya Rabu malam.", at: at("2026-11-30", "08:44") },
      { id: "m3", mine: false, body: "Nanti praktikum bawa laptop masing-masing ya", at: at("2026-11-30", "08:47") },
    ] },
  { id: "ch2", name: "Teman Demo 4", initials: "T4", preview: "Terima kasih catatannya!", at: at("2026-11-29", "21:10"), unread: 0,
    messages: [
      { id: "m4", mine: true, body: "Ini catatan Matematika Dasar minggu lalu.", at: at("2026-11-29", "21:02") },
      { id: "m5", mine: false, body: "Terima kasih catatannya!", at: at("2026-11-29", "21:10") },
    ] },
];

export interface Notification { id: string; title: string; body: string; at: Date; read: boolean; href: string; kind: "tugas" | "kelas" | "absensi" }
export const notifications: Notification[] = [
  { id: "n1", title: "Tugas baru di Kewarganegaraan", body: "Esai Refleksi Nilai Kebangsaan, tenggat 11 Des.", at: at("2026-11-30", "07:01"), read: false, href: "/app/tugas/t4", kind: "tugas" },
  { id: "n2", title: "Absensi Pemrograman Dasar dibuka", body: "Batas waktu pukul 09.40 WIB.", at: at("2026-11-30", "08:00"), read: false, href: "/app/absensi", kind: "absensi" },
  { id: "n3", title: "Komentar baru di Laporan Praktikum 5", body: "Dosen Demo 1 membalas pertanyaan kelas.", at: at("2026-11-28", "08:15"), read: true, href: "/app/tugas/t1", kind: "tugas" },
  { id: "n4", title: "Materi baru di Logika Digital", body: "Kelas ini sudah tidak ada di daftar (contoh tautan rusak).", at: at("2026-11-20", "10:00"), read: true, href: "/app/kelas/tidak-ada", kind: "kelas" },
];

export interface News { id: string; section: "kampus" | "pendidikan"; title: string; summary: string; body: string[]; at: Date }
export const news: News[] = [
  { id: "b1", section: "pendidikan", title: "Tips menyusun jadwal belajar mingguan", summary: "Cara sederhana membagi waktu antara kuliah, praktikum dan tugas.", at: at("2026-11-28", "09:00"),
    body: ["Mulai dengan menuliskan semua jadwal tetap: kuliah, praktikum dan kegiatan rutin.", "Sisihkan blok waktu 60–90 menit untuk tugas besar, dan tandai tenggat di kalender.", "Tinjau ulang jadwal setiap Minggu malam agar minggu berikutnya lebih tenang."] },
  { id: "b2", section: "pendidikan", title: "Mengenal literasi AI untuk mahasiswa", summary: "Gunakan alat AI sebagai pendamping belajar, bukan pengganti berpikir.", at: at("2026-11-24", "09:00"),
    body: ["Alat AI dapat membantu merangkum dan membuat latihan, tetapi hasilnya perlu diperiksa.", "Jangan memasukkan data pribadi atau materi yang tidak boleh dibagikan.", "Cantumkan penggunaan AI sesuai aturan dosen."] },
];
// Berita kampus is empty in the reference (REF07); kept empty here so the empty state is visible.

export interface MediaItem { id: string; name: string; kind: Attachment["kind"]; size: string; at: Date; courseId?: string }
export const media: MediaItem[] = [
  { id: "md1", name: "laporan-praktikum-4.pdf", kind: "pdf", size: "860 KB", at: at("2026-11-21", "22:10"), courseId: "if101" },
  { id: "md2", name: "foto-papan-tulis.jpg", kind: "image", size: "2,1 MB", at: at("2026-11-19", "10:45"), courseId: "ma101" },
  { id: "md3", name: "presentasi-kelompok.pptx", kind: "slide", size: "4,8 MB", at: at("2026-11-12", "16:30"), courseId: "uk102" },
  { id: "md4", name: "catatan-logika.docx", kind: "doc", size: "96 KB", at: at("2026-11-08", "20:00"), courseId: "if103" },
];

export interface ExploreCourse { id: string; group: "Kelas Merdeka" | "SPADA"; title: string; provider: string; weeks: number }
// Example catalogue only: not an active catalogue (PROTOTYPE O02).
export const explore: ExploreCourse[] = [
  { id: "x1", group: "Kelas Merdeka", title: "Dasar Jaringan Komputer", provider: "Penyelenggara contoh", weeks: 6 },
  { id: "x2", group: "Kelas Merdeka", title: "Desain Antarmuka untuk Pemula", provider: "Penyelenggara contoh", weeks: 4 },
  { id: "x3", group: "Kelas Merdeka", title: "Statistika Terapan", provider: "Penyelenggara contoh", weeks: 8 },
  { id: "x4", group: "SPADA", title: "Kalkulus Dasar (SPADA contoh)", provider: "Mitra contoh", weeks: 12 },
  { id: "x5", group: "SPADA", title: "Bahasa Inggris Akademik (SPADA contoh)", provider: "Mitra contoh", weeks: 10 },
];

export interface AcademicModule { slug: string; title: string; description: string; icon: string }
// MyAcademic shortcuts observed only as menu items (REF08): each opens a placeholder module.
export const academicModules: AcademicModule[] = [
  { slug: "presensi-qr", title: "Presensi QR Code", description: "Pindai kode QR presensi di kelas.", icon: "QrCode" },
  { slug: "kartu-mahasiswa", title: "Kartu Mahasiswa", description: "Kartu identitas mahasiswa digital.", icon: "IdCard" },
  { slug: "keuangan", title: "Keuangan", description: "Tagihan dan status pembayaran kuliah.", icon: "Wallet" },
  { slug: "krs", title: "KRS", description: "Kartu Rencana Studi semester berjalan.", icon: "ClipboardList" },
  { slug: "khs", title: "KHS", description: "Kartu Hasil Studi per semester.", icon: "FileText" },
  { slug: "tugas-akhir", title: "Tugas Akhir", description: "Pengajuan dan bimbingan tugas akhir.", icon: "GraduationCap" },
  { slug: "konsultasi", title: "Konsultasi Akademik", description: "Jadwal konsultasi dengan dosen wali.", icon: "MessagesSquare" },
  { slug: "kalender-akademik", title: "Kalender Akademik", description: "Tanggal penting semester.", icon: "CalendarRange" },
];

export interface StudyTool { id: string; title: string; description: string; icon: string }
export const studyTools: StudyTool[] = [
  { id: "bantu", title: "Bantu belajar", description: "Tanya jawab materi dari catatan Anda.", icon: "Sparkles" },
  { id: "kuis", title: "Kuis", description: "Buat soal latihan dari topik.", icon: "ListChecks" },
  { id: "flashcard", title: "Flashcard", description: "Kartu hafalan istilah penting.", icon: "Layers" },
  { id: "panduan", title: "Panduan belajar", description: "Ringkasan terstruktur per bab.", icon: "BookOpen" },
  { id: "gambar", title: "Buat gambar", description: "Ilustrasi sederhana untuk catatan.", icon: "Image" },
  { id: "notebook", title: "Notebook kelas", description: "Kumpulan catatan per kelas.", icon: "NotebookPen" },
];

export const faqs = [
  { q: "Apakah CampusOS aplikasi resmi kampus?", a: "Bukan. CampusOS adalah prototipe independen. Data yang tampil adalah data contoh dan tidak terhubung ke SIM Kuliah, EdLink atau Google Classroom." },
  { q: "Apakah absensi di CampusOS tercatat resmi?", a: "Tidak. Absensi di prototipe hanya simulasi. Untuk presensi resmi, gunakan sistem kampus." },
  { q: "Bagaimana cara memasang aplikasi di ponsel?", a: "Di Android, buka menu browser lalu pilih Instal aplikasi. Di iPhone, buka di Safari, ketuk Bagikan lalu Tambahkan ke Layar Utama." },
  { q: "Apakah aplikasi bisa dibuka tanpa internet?", a: "Kerangka aplikasi dan data contoh terakhir tetap tampil. Tindakan yang perlu koneksi, seperti absensi dan mengirim pesan, dinonaktifkan sampai koneksi kembali." },
  { q: "Data apa saja yang disimpan?", a: "Prototipe hanya menyimpan sesi demo dan preferensi tampilan di perangkat Anda. Tidak ada kata sandi yang disimpan atau dikirim." },
];

/** Social links: none are verified yet, so the hub shows its empty state (PROMPT §6: never fake links). */
export const socialLinks: { platform: string; icon: string; href: string }[] = [];
