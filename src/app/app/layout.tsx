"use client";
import type { ReactNode } from "react";
import { Shell } from "@/lib/router";
import { RequireAuth } from "@/layouts/AppLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell layout={RequireAuth}>{children}</Shell>;
}
