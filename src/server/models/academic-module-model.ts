import "server-only";
import type { AcademicModuleDto } from "./academic-module-schema";

const catalog = [
  { slug: "presensi-qr", title: "Presensi QR Code", description: "Pindai kode QR presensi di kelas.", icon: "QrCode" },
  { slug: "kartu-mahasiswa", title: "Kartu Mahasiswa", description: "Kartu identitas mahasiswa digital.", icon: "IdCard" },
  { slug: "keuangan", title: "Keuangan", description: "Tagihan dan status pembayaran kuliah.", icon: "Wallet" },
  { slug: "krs", title: "KRS", description: "Kartu Rencana Studi semester berjalan.", icon: "ClipboardList" },
  { slug: "khs", title: "KHS", description: "Kartu Hasil Studi per semester.", icon: "FileText" },
  { slug: "tugas-akhir", title: "Tugas Akhir", description: "Pengajuan dan bimbingan tugas akhir.", icon: "GraduationCap" },
  { slug: "konsultasi", title: "Konsultasi Akademik", description: "Jadwal konsultasi dengan dosen wali.", icon: "MessagesSquare" },
  { slug: "kalender-akademik", title: "Kalender Akademik", description: "Tanggal penting semester.", icon: "CalendarRange" },
] satisfies AcademicModuleDto[];

export interface AcademicModulePage { items: AcademicModuleDto[]; total: number }

export async function listAcademicModules(offset: number, limit: number): Promise<AcademicModulePage> {
  return { items: catalog.slice(offset, offset + limit), total: catalog.length };
}

export async function findAcademicModule(slug: string): Promise<AcademicModuleDto | null> {
  return catalog.find((module) => module.slug === slug) ?? null;
}
