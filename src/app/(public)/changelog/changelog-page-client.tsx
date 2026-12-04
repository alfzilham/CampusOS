"use client";
import Changelog from "@/views/public/Changelog";
import type { ChangelogEntry } from "@/lib/changelog";

export default function ChangelogPageClient({ entries }: { entries: ChangelogEntry[] }) { return <Changelog entries={entries} />; }
