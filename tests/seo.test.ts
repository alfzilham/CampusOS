import { describe, expect, it } from "vitest";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import { canonicalMetadata, siteMetadataBase, siteUrl } from "../src/lib/seo";
import { docs } from "../src/lib/docs";
import { readFileSync } from "node:fs";
import { parseChangelog } from "../src/lib/changelog";

describe("public SEO metadata", () => {
  it("uses the configured auth origin as the metadata base and resolves public URLs", () => {
    expect(siteMetadataBase("https://campusos.example.test").origin).toBe("https://campusos.example.test");
    expect(siteUrl("/sitemap.xml", "https://campusos.example.test")).toBe("https://campusos.example.test/sitemap.xml");
    expect(canonicalMetadata("/docs").alternates?.canonical).toBe("/docs");
  });

  it("allows public crawling while excluding app and API routes", () => {
    const result = robots();
    expect(result.rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/app", "/app/", "/api", "/api/"] });
    expect(result.sitemap).toBe(siteUrl("/sitemap.xml"));
  });

  it("lists only public top-level pages and public detail pages in the sitemap", () => {
    const entries = sitemap().map(({ url }) => url);
    const base = process.env.BETTER_AUTH_URL || "http://localhost:3000";
    expect(entries).toContain(siteUrl("/", base));
    expect(entries).toContain(siteUrl("/docs", base));
    expect(entries).toContain(siteUrl("/changelog", base));
    for (const doc of docs) expect(entries).toContain(siteUrl(`/docs/${encodeURIComponent(doc.slug)}`, base));
    for (const entry of parseChangelog(readFileSync("CHANGELOG.md", "utf8"))) expect(entries).toContain(siteUrl(`/changelog/${encodeURIComponent(entry.slug)}`, base));
    expect(entries.some((url) => new URL(url).pathname.startsWith("/app") || new URL(url).pathname.startsWith("/api"))).toBe(false);
  });

  it("generates the Open Graph graphic from the repository brand lockup", async () => {
    const { readFile } = await import("node:fs/promises");
    const { resolve } = await import("node:path");
    const route = await readFile(resolve(process.cwd(), "src/app/opengraph-image.tsx"), "utf8");
    expect(route).toContain("assets/branding/logo-lockup.png");
    expect(route).toContain("width: 1200, height: 630");
  });
});
