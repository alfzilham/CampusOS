"use client";
import type { ReactNode } from "react";
import { Shell } from "@/lib/router";
import { PublicLayout } from "@/layouts/PublicLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell layout={PublicLayout}>{children}</Shell>;
}
