import type { Metadata } from "next";
import { getChangelogEntries } from "@/server/changelog-source";
import ChangelogVersionPageClient from "./changelog-version-page-client";
import { canonicalMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ version: string }> }): Promise<Metadata> {
  const { version } = await params;
  const entry = getChangelogEntries().find((item) => item.slug === version);
  if (!entry) return { title: "Versi tidak ditemukan", robots: { index: false, follow: false } };
  return { title: `Versi ${entry.version}`, ...canonicalMetadata(`/changelog/${encodeURIComponent(version)}`) };
}

export default async function Page({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  return <ChangelogVersionPageClient version={version} entries={getChangelogEntries()} />;
}
