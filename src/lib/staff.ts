"use client";
import { useEffect, useState } from "react";
import { api } from "./staff-api";

export type StaffRole = "lecturer" | "admin" | "assistant";
export interface StaffMe { id: string; name: string; email: string; role: "student" | "assistant" | "lecturer" | "admin" }

export type StaffSession =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "wrong-role"; me: StaffMe }
  | { status: "ready"; me: StaffMe & { role: StaffRole } };

/** Reads the signed-in account once; the server still authorizes every request. */
export function useStaffSession(): StaffSession {
  const [session, setSession] = useState<StaffSession>({ status: "loading" });
  useEffect(() => {
    let live = true;
    api<StaffMe>("/api/v1/me")
      .then(({ data }) => {
        if (!live) return;
        setSession(data.role === "student" ? { status: "wrong-role", me: data } : { status: "ready", me: data as StaffMe & { role: StaffRole } });
      })
      .catch(() => { if (live) setSession({ status: "anonymous" }); });
    return () => { live = false; };
  }, []);
  return session;
}

export interface StaffNavItem { to: string; label: string; roles: StaffRole[] }

/** Only pages that exist are listed; each staff PR adds its entries. */
export const staffNav: StaffNavItem[] = [
  { to: "/staff", label: "Ringkasan", roles: ["lecturer", "admin", "assistant"] },
  { to: "/staff/kelas", label: "Kelas", roles: ["lecturer", "admin"] },
  { to: "/staff/bimbingan", label: "Bimbingan", roles: ["lecturer"] },
  { to: "/staff/pengguna", label: "Pengguna", roles: ["admin"] },
  { to: "/staff/persetujuan", label: "Persetujuan peran", roles: ["admin"] },
  { to: "/staff/tugas-akhir", label: "Tugas akhir", roles: ["admin"] },
  { to: "/staff/berita", label: "Berita", roles: ["admin"] },
  { to: "/staff/laporan", label: "Laporan konten", roles: ["admin"] },
  { to: "/staff/impor", label: "Impor CSV", roles: ["admin"] },
  { to: "/staff/kalender", label: "Kalender akademik", roles: ["admin"] },
  { to: "/staff/audit", label: "Log audit", roles: ["admin"] },
  { to: "/staff/asisten", label: "Kelas asisten", roles: ["assistant"] },
  { to: "/staff/asisten/jadwal", label: "Jadwal asisten", roles: ["assistant"] },
  { to: "/staff/akun", label: "Akun saya", roles: ["lecturer", "admin", "assistant"] },
];

export function homeFor(role: StaffMe["role"]): string {
  return role === "lecturer" || role === "admin" ? "/staff" : "/app";
}
