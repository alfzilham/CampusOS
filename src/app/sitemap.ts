import type { MetadataRoute } from "next";
import { docs } from "../lib/docs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseChangelog } from "../lib/changelog";
import { siteUrl } from "../lib/seo";

const publicPaths = [
  "/",
  "/docs",
  "/changelog",
  ...docs.map((doc) => `/docs/${encodeURIComponent(doc.slug)}`),
  ...parseChangelog(readFileSync(join(process.cwd(), "CHANGELOG.md"), "utf8")).map((entry) => `/changelog/${encodeURIComponent(entry.slug)}`),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map((path) => ({ url: siteUrl(path) }));
}
