import type { Metadata } from "next";
import { releases } from "@/lib/fixtures";
import ChangelogVersionPageClient from "./changelog-version-page-client";
import { canonicalMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ version: string }> }): Promise<Metadata> {
  const { version } = await params;
  const release = releases.find((item) => item.version === version);
  if (!release) return { title: "Versi tidak ditemukan", robots: { index: false, follow: false } };
  return { title: `Versi ${release.version}`, ...canonicalMetadata(`/changelog/${encodeURIComponent(version)}`) };
}

export default function Page() { return <ChangelogVersionPageClient />; }
