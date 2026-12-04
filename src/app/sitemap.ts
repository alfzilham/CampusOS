import type { MetadataRoute } from "next";
import { docs } from "../lib/docs";
import { releases } from "../lib/fixtures";
import { siteUrl } from "../lib/seo";

const publicPaths = [
  "/",
  "/docs",
  "/changelog",
  ...docs.map((doc) => `/docs/${encodeURIComponent(doc.slug)}`),
  ...releases.map((release) => `/changelog/${encodeURIComponent(release.version)}`),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({ url: siteUrl(path) }));
}
