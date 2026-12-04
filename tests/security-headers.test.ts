import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("security response headers", () => {
  it("sets the baseline security headers on every path", async () => {
    const rules = await nextConfig.headers?.();
    expect(rules).toHaveLength(2);
    expect(rules?.[0].source).toBe("/:path*");
    expect(rules?.[1].source).toBe("/downloads/android.json");
    expect(rules?.[1].headers).toEqual([{ key: "Cache-Control", value: "public, max-age=60, stale-while-revalidate=300" }]);

    const headers = new Map(rules?.[0].headers?.map(({ key, value }) => [key, value]));
    expect(headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=()");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
  });

  it("starts CSP in report-only mode and never opens wildcard sources", async () => {
    const rules = await nextConfig.headers?.();
    const headers = new Map(rules?.[0].headers?.map(({ key, value }) => [key, value]));
    const policy = headers.get("Content-Security-Policy-Report-Only");

    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).not.toMatch(/(?:^|\s)\*(?:\s|;|$)/);
    expect(headers.has("Content-Security-Policy")).toBe(false);
    expect([...headers.keys()].some((key) => key.toLowerCase().startsWith("access-control-allow-origin"))).toBe(false);
  });
});
