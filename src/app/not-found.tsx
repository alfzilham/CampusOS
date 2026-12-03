"use client";
import { Shell } from "@/lib/router";
import { PublicLayout } from "@/layouts/PublicLayout";
import NotFound from "@/views/public/NotFound";

export default function GlobalNotFound() {
  return <Shell layout={PublicLayout}><NotFound /></Shell>;
}
