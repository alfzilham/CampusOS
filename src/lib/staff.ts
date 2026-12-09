"use client";
import { useEffect, useState } from "react";
import { api } from "./staff-api";

export type StaffRole = "lecturer" | "admin";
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
        setSession(data.role === "lecturer" || data.role === "admin" ? { status: "ready", me: data as StaffMe & { role: StaffRole } } : { status: "wrong-role", me: data });
      })
      .catch(() => { if (live) setSession({ status: "anonymous" }); });
    return () => { live = false; };
  }, []);
  return session;
}

export interface StaffNavItem { to: string; label: string; roles: StaffRole[] }

/** Only pages that exist are listed; each staff PR adds its entries. */
export const staffNav: StaffNavItem[] = [
  { to: "/staff", label: "Ringkasan", roles: ["lecturer", "admin"] },
  { to: "/staff/kelas", label: "Kelas", roles: ["lecturer", "admin"] },
  { to: "/staff/akun", label: "Akun saya", roles: ["lecturer", "admin"] },
];

export function homeFor(role: StaffMe["role"]): string {
  return role === "lecturer" || role === "admin" ? "/staff" : "/app";
}
