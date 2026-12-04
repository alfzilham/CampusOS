import type { Metadata } from "next";
import OAuthConsent from "@/views/public/OAuthConsent";

export const metadata: Metadata = { title: "Persetujuan akses", robots: { index: false, follow: false } };

export default function Page() {
  return <OAuthConsent />;
}
