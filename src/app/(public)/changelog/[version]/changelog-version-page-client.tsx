"use client";
import ChangelogVersion from "@/views/public/ChangelogVersion";
import type { ChangelogEntry } from "@/lib/changelog";

export default function ChangelogVersionPageClient({ version, entries }: { version: string; entries: ChangelogEntry[] }) { return <ChangelogVersion key={version} entries={entries} />; }
