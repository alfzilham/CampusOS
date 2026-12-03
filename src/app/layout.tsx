import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import "../app.css";
import { Providers } from "./providers";

// No `title` here: each screen sets document.title itself (useDocumentTitle), and a metadata title would overwrite it.
export const metadata: Metadata = {
  description: "Prototipe CampusOS: jadwal, tugas dan absensi kuliah untuk mahasiswa Universitas Syiah Kuala. Data contoh.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#103C2D",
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
