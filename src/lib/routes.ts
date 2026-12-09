import { courseById, conversations, news, taskById, academicModules } from "./fixtures";
import { docBySlug } from "./docs";
import type { Params } from "./router";

/** Page title and parent (back button / breadcrumb) for each route. First match wins. */
export interface RouteHandle {
  title: string | ((p: Params) => string);
  parent?: { label: string; to: string };
}

const lainnya = { label: "Lainnya", to: "/app/lainnya" };
const h = (title: RouteHandle["title"], parent?: RouteHandle["parent"]): RouteHandle => ({ title, parent });

export const routeMeta: [pattern: string, handle: RouteHandle][] = [
  ["/", h("CampusOS")],
  ["/docs", h("Dokumentasi")],
  ["/docs/:slug", h((p) => docBySlug(p.slug!)?.title ?? "Panduan tidak ditemukan", { label: "Dokumentasi", to: "/docs" })],
  ["/changelog", h("Changelog")],
  ["/changelog/:version", h((p) => `Versi ${p.version}`, { label: "Changelog", to: "/changelog" })],
  ["/login", h("Masuk")],
  ["/consent", h("Izin akses")],
  ["/daftar", h("Daftar")],
  ["/verifikasi-email", h("Verifikasi email")],
  ["/lupa-kata-sandi", h("Lupa kata sandi")],
  ["/atur-ulang-kata-sandi", h("Atur ulang kata sandi")],
  ["/app/onboarding", h("Lengkapi profil")],
  ["/staff", h("Ringkasan staf")],
  ["/staff/akun", h("Akun saya")],
  ["/staff/kelas", h("Kelas")],
  ["/staff/bimbingan", h("Bimbingan")],
  ["/staff/pengguna", h("Pengguna")],
  ["/staff/persetujuan", h("Persetujuan peran")],
  ["/staff/tugas-akhir", h("Tugas akhir")],
  ["/staff/berita", h("Berita")],
  ["/staff/laporan", h("Laporan konten")],
  ["/staff/impor", h("Impor CSV")],
  ["/staff/kalender", h("Kalender akademik")],
  ["/staff/audit", h("Log audit")],
  ["/app/bimbingan", h("Bimbingan akademik", { label: "Lainnya", to: "/app/lainnya" })],
  ["/staff/asisten", h("Kelas asisten")],
  ["/staff/asisten/jadwal", h("Jadwal asisten")],
  ["/app", h("Beranda")],
  ["/app/jadwal", h("Jadwal")],
  ["/app/jadwal/semester", h("Jadwal semester", { label: "Jadwal", to: "/app/jadwal" })],
  ["/app/kalender", h("Kalender", { label: "Jadwal", to: "/app/jadwal" })],
  ["/app/absensi", h("Absensi", lainnya)],
  ["/app/rps", h("RPS", lainnya)],
  ["/app/kontrak-kuliah", h("Kontrak kuliah", lainnya)],
  ["/app/asisten-lab/absensi", h("Absensi asisten lab", lainnya)],
  ["/app/asisten-lab/jadwal", h("Jadwal asisten lab", lainnya)],
  ["/app/kelas", h("Kelas")],
  ["/app/kelas/arsip", h("Kelas diarsipkan", { label: "Kelas", to: "/app/kelas" })],
  ["/app/kelas/:id", h((p) => courseById(p.id!)?.title ?? "Kelas tidak ditemukan", { label: "Kelas", to: "/app/kelas" })],
  ["/app/kelas/:id/presensi", h("Detail presensi", { label: "Kelas", to: "/app/kelas" })],
  ["/app/tugas", h("Tugas")],
  ["/app/tugas/:id", h((p) => taskById(p.id!)?.title ?? "Tugas tidak ditemukan", { label: "Tugas", to: "/app/tugas" })],
  ["/app/lainnya", h("Lainnya")],
  ["/app/jelajah", h("Jelajah", lainnya)],
  ["/app/obrolan", h("Obrolan", lainnya)],
  ["/app/obrolan/:id", h((p) => conversations.find((c) => c.id === p.id)?.name ?? "Percakapan", { label: "Obrolan", to: "/app/obrolan" })],
  ["/app/berita", h("Berita", lainnya)],
  ["/app/berita/:id", h((p) => news.find((n) => n.id === p.id)?.title ?? "Berita", { label: "Berita", to: "/app/berita" })],
  ["/app/profil", h("Profil", lainnya)],
  ["/app/akun", h("Kelola akun", lainnya)],
  ["/app/pengaturan", h("Pengaturan", lainnya)],
  ["/app/notifikasi", h("Notifikasi", lainnya)],
  ["/app/media", h("Media", lainnya)],
  ["/app/akademik", h("MyAcademic", lainnya)],
  ["/app/akademik/:module", h((p) => academicModules.find((m) => m.slug === p.module)?.title ?? "Modul", { label: "MyAcademic", to: "/app/akademik" })],
  ["/app/alat-belajar", h("Alat belajar", lainnya)],
  ["/app/bantuan", h("Bantuan", lainnya)],
  ["/app/sosial", h("Sosial", lainnya)],
  ["/app/install", h("Pasang aplikasi", lainnya)],
];

export function matchRoute(pathname: string): { title: string; parent?: { label: string; to: string } } {
  const parts = pathname.replace(/\/+$/, "").split("/");
  for (const [pattern, handle] of routeMeta) {
    const pp = pattern.replace(/\/+$/, "").split("/");
    if (pp.length !== parts.length) continue;
    const params: Params = {};
    if (!pp.every((seg, i) => (seg.startsWith(":") ? ((params[seg.slice(1)] = decodeURIComponent(parts[i])), true) : seg === parts[i]))) continue;
    return { title: typeof handle.title === "function" ? handle.title(params) : handle.title, parent: handle.parent };
  }
  return { title: "Halaman tidak ditemukan" };
}
