import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import "../app.css";
import { Providers } from "./providers";
import { siteMetadataBase } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: siteMetadataBase(),
  title: { default: "CampusOS", template: "%s | CampusOS" },
  description: "CampusOS membantu mahasiswa mengatur jadwal, kelas, tugas, dan absensi.",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "CampusOS",
    title: "CampusOS",
    description: "CampusOS membantu mahasiswa mengatur jadwal, kelas, tugas, dan absensi.",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#13794C",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        {/* Bootstrap Icons: social glyphs only (pinned version). */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" />
      </head>
      <body>
        <Suspense fallback={null}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
