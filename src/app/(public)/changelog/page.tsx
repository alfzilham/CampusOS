import type { Metadata } from "next";
import ChangelogPageClient from "./changelog-page-client";
import { canonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = { title: "Changelog", ...canonicalMetadata("/changelog") };

export default function Page() { return <ChangelogPageClient />; }
