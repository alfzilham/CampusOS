// Navigation model shared by bottom nav, rail, sidebar, drawer, Lainnya hub and global search.
import {
  BookOpen, Bell, CalendarDays, CalendarRange, ClipboardCheck, ClipboardList, Compass, Download, Ellipsis, FileSignature,
  FileText, FolderOpen, GraduationCap, HelpCircle, House, LayoutGrid, MessagesSquare, Newspaper, ScrollText, Settings,
  Share2, Sparkles, UserRound, ShieldCheck, FlaskConical, type LucideIcon,
} from "lucide-react";

const serverMode = process.env.NEXT_PUBLIC_CAMPUSOS_DEMO_MODE !== "true";

export interface NavItem { to: string; label: string; icon: LucideIcon; description?: string; assistantOnly?: boolean }
export interface NavGroup { id: string; label: string; items: NavItem[]; assistantOnly?: boolean }

/** Exactly five primary destinations (PROMPT §4). */
export const tabs: NavItem[] = [
  { to: "/app", label: "Beranda", icon: House },
  { to: "/app/jadwal", label: "Jadwal", icon: CalendarDays },
  { to: "/app/kelas", label: "Kelas", icon: BookOpen },
  { to: "/app/tugas", label: "Tugas", icon: ClipboardList },
  { to: "/app/lainnya", label: "Lainnya", icon: Ellipsis },
];

/** Which primary tab owns a path, so detail pages keep the right tab active. */
export function tabFor(path: string): string {
  if (path === "/app" || path === "/app/") return "/app";
  if (path.startsWith("/app/jadwal") || path.startsWith("/app/kalender")) return "/app/jadwal";
  if (path.startsWith("/app/kelas")) return "/app/kelas";
  if (path.startsWith("/app/tugas")) return "/app/tugas";
  return "/app/lainnya";
}

export const groups: NavGroup[] = [
  { id: "utama", label: "Utama", items: [
    { to: "/app", label: "Beranda", icon: House },
    { to: "/app/jadwal", label: "Jadwal hari ini", icon: CalendarDays },
    { to: "/app/kalender", label: "Kalender", icon: CalendarRange },
    { to: "/app/kelas", label: "Kelas", icon: BookOpen },
    { to: "/app/tugas", label: "Tugas", icon: ClipboardList },
  ] },
  { id: "akademik", label: "Akademik", items: [
    { to: "/app/absensi", label: "Absensi", icon: ClipboardCheck, description: "Status waktu absensi kelas" },
    { to: "/app/jadwal/semester", label: "Jadwal semester", icon: CalendarRange, description: "Daftar mata kuliah per semester" },
    { to: "/app/rps", label: "RPS", icon: ScrollText, description: "Rencana Pembelajaran Semester" },
    { to: "/app/kontrak-kuliah", label: "Kontrak kuliah", icon: FileSignature, description: "Kontrak perkuliahan per mata kuliah" },
    { to: "/app/bimbingan", label: "Bimbingan", icon: ClipboardCheck, description: "Konsultasi dosen PA dan tugas akhir" },
    { to: "/app/akademik", label: "MyAcademic", icon: LayoutGrid, description: "Pintasan layanan akademik" },
  ] },
  { id: "asisten", label: "Asisten lab", assistantOnly: true, items: [
    { to: serverMode ? "/staff/asisten" : "/app/asisten-lab/absensi", label: "Absensi asisten", icon: FlaskConical, description: "Kehadiran sebagai asisten lab" },
    { to: serverMode ? "/staff/asisten/jadwal" : "/app/asisten-lab/jadwal", label: "Jadwal asisten", icon: CalendarDays, description: "Pertemuan praktikum yang Anda dampingi" },
  ] },
  { id: "jelajah", label: "Kelas & komunikasi", items: [
    { to: "/app/jelajah", label: "Jelajah", icon: Compass, description: "Katalog kelas dan gabung dengan kode kelas" },
    { to: "/app/obrolan", label: "Obrolan", icon: MessagesSquare, description: "Pesan dengan teman sekelas" },
    { to: "/app/berita", label: "Berita", icon: Newspaper, description: "Berita kampus dan kabar pendidikan" },
    { to: "/app/alat-belajar", label: "Alat belajar", icon: Sparkles, description: "Pratinjau alat belajar berbasis AI" },
    { to: "/app/media", label: "Media", icon: FolderOpen, description: "Berkas yang pernah Anda unggah" },
  ] },
  { id: "akun", label: "Akun", items: [
    { to: "/app/profil", label: "Profil", icon: UserRound },
    { to: "/app/akun", label: "Kelola akun", icon: ShieldCheck },
    { to: "/app/notifikasi", label: "Notifikasi", icon: Bell },
    { to: "/app/pengaturan", label: "Pengaturan", icon: Settings },
  ] },
  { id: "bantuan", label: "Bantuan", items: [
    { to: "/docs", label: "Dokumentasi", icon: FileText },
    { to: "/changelog", label: "Changelog", icon: GraduationCap },
    { to: "/app/bantuan", label: "Bantuan", icon: HelpCircle },
    { to: "/app/install", label: "Pasang aplikasi", icon: Download },
    { to: "/app/sosial", label: "Sosial", icon: Share2 },
  ] },
];

/** Active test for sidebar links: exact for /app and /app/jadwal, prefix for the rest. */
export function isActive(to: string, path: string) {
  if (to === "/app" || to === "/app/jadwal") return path === to || path === to + "/";
  return path === to || path.startsWith(to + "/");
}
