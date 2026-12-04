import type { Metadata } from "next";
import DocsPageClient from "./docs-page-client";
import { canonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = { title: "Dokumentasi", ...canonicalMetadata("/docs") };

export default function Page() { return <DocsPageClient />; }
