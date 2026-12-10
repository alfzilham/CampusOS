export interface AcademicModule { slug: string; title: string; description: string; icon: string }

/** Modules that live on their own screen rather than inside the module page. */
export const MODULE_REDIRECTS: Record<string, string> = {
  "presensi-qr": "/app/absensi",
  "tugas-akhir": "/app/bimbingan",
  konsultasi: "/app/bimbingan",
};
