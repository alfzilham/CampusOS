import type { Metadata } from "next";
import { docs } from "@/lib/docs";
import DocArticlePageClient from "./doc-article-page-client";
import { canonicalMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = docs.find((item) => item.slug === slug);
  if (!doc) return { title: "Panduan tidak ditemukan", robots: { index: false, follow: false } };
  return { title: doc.title, ...canonicalMetadata(`/docs/${encodeURIComponent(slug)}`) };
}

export default function Page() { return <DocArticlePageClient />; }
