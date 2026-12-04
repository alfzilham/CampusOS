import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

describe("CampusOS branding assets", () => {
  it("uses the supplied optimized lockup at the top of the README", () => {
    const readme = read("README.md");
    expect(readme.startsWith('<p align="center">')).toBe(true);
    expect(readme).toContain('src="assets/branding/logo-lockup.webp" alt="CampusOS"');
    expect(existsSync(resolve(root, "assets/branding/logo-lockup.webp"))).toBe(true);
  });

  it("serves the compact WebP mark and 192/512 PNG icons", () => {
    const manifest = JSON.parse(read("public/manifest.webmanifest")) as {
      theme_color: string;
      background_color: string;
      icons: Array<{ src: string; sizes: string; type: string }>;
    };
    expect(manifest.theme_color).toBe("#13794C");
    expect(manifest.background_color).toBe("#FFFFFF");
    expect(manifest.icons.map(({ sizes }) => sizes)).toEqual(["192x192", "512x512"]);
    for (const icon of manifest.icons) {
      expect(icon.type).toBe("image/png");
      expect(existsSync(resolve(root, "public", icon.src.slice(1)))).toBe(true);
    }
    expect(existsSync(resolve(root, "public/logo-mark.webp"))).toBe(true);
    expect(statSync(resolve(root, "public/logo-mark.webp")).size).toBeLessThan(100_000);
  });

  it("keeps metadata, viewport color, and the service worker cache aligned", () => {
    const layout = read("src/app/layout.tsx");
    const serviceWorker = read("public/sw.js");
    expect(layout).toContain('url: "/icon-192.png"');
    expect(layout).toContain('themeColor: "#13794C"');
    expect(serviceWorker).toContain("cos-shell-${safeBuild}");
    expect(serviceWorker).toContain('"/logo-mark.webp"');
    expect(serviceWorker).not.toContain("/icon.svg");
  });
});
