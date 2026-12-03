"use client";
import type { ReactNode } from "react";
import { Shell } from "@/lib/router";
import { RequireAssistant } from "@/layouts/RequireAssistant";

export default function Layout({ children }: { children: ReactNode }) {
  return <Shell layout={RequireAssistant}>{children}</Shell>;
}
