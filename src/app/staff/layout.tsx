"use client";
import type { ReactNode } from "react";
import { StaffLayout } from "@/layouts/StaffLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return <StaffLayout>{children}</StaffLayout>;
}
