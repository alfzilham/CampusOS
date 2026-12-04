/** Features that currently have demo fixtures but no server-backed API. */
export const demoOnlyFeatures = {
  attendance: {
    title: "Absensi",
    description: "Informasi kehadiran mata kuliah.",
    unavailable: "Data absensi belum terhubung ke layanan kampus.",
    width: "max-w-[800px]",
  },
  assistantAttendance: {
    title: "Absensi asisten lab",
    description: "Status absensi pendampingan praktikum.",
    unavailable: "Data absensi asisten belum terhubung ke layanan kampus.",
    width: "max-w-[800px]",
  },
  assistantSchedule: {
    title: "Jadwal asisten lab",
    description: "Jadwal penugasan pendampingan praktikum.",
    unavailable: "Jadwal asisten belum terhubung ke layanan kampus.",
    width: "max-w-[1100px]",
  },
  news: {
    title: "Berita",
    description: "Berita kampus dan kabar pendidikan.",
    unavailable: "Sumber berita resmi belum terhubung.",
    width: "max-w-[1100px]",
  },
  rps: {
    title: "RPS",
    description: "Rencana Pembelajaran Semester.",
    unavailable: "Katalog RPS belum terhubung ke layanan kampus.",
    width: "max-w-[1100px]",
  },
  contract: {
    title: "Kontrak kuliah",
    description: "Informasi kontrak mata kuliah.",
    unavailable: "Data kontrak kuliah belum terhubung ke layanan kampus.",
    width: "max-w-[1100px]",
  },
  explore: {
    title: "Jelajah",
    description: "Katalog kelas dan sumber belajar.",
    unavailable: "Katalog kelas belum tersedia.",
    width: "max-w-[1280px]",
  },
  chat: {
    title: "Pesan",
    description: "Percakapan dengan komunitas kampus.",
    unavailable: "Layanan pesan belum terhubung.",
    width: "max-w-[1100px]",
  },
  media: {
    title: "Media",
    description: "Berkas yang diunggah ke tugas.",
    unavailable: "Layanan media belum terhubung.",
    width: "max-w-[800px]",
  },
} as const;

export type DemoOnlyFeature = keyof typeof demoOnlyFeatures;

export function isFeatureAvailable(feature: DemoOnlyFeature, demoMode: boolean): boolean {
  return demoMode || !(feature in demoOnlyFeatures);
}
