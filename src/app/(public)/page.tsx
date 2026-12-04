import type { Metadata } from "next";
import LandingPageClient from "./landing-page-client";
import { canonicalMetadata } from "@/lib/seo";

export const metadata: Metadata = { title: "Beranda", ...canonicalMetadata("/") };

export default function Page() { return <LandingPageClient />; }
