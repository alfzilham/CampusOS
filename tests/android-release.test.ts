import { describe, expect, it } from "vitest";
import { androidReleaseMetadata, androidReleaseSchema } from "../src/lib/android-release";

describe("Android release metadata", () => {
  it("validates the unreleased metadata served to clients", () => {
    expect(androidReleaseSchema.safeParse(androidReleaseMetadata).success).toBe(true);
  });

  it("requires complete HTTPS release details before exposing a download", () => {
    const release = {
      ...androidReleaseMetadata,
      version: "1.0.0",
      build: 1,
      minSupportedBuild: 1,
      releasedAt: "2026-12-04T00:00:00.000Z",
      sizeBytes: 1024,
      sha256: "a".repeat(64),
      url: "https://example.com/campusos.apk",
    };
    expect(androidReleaseSchema.safeParse(release).success).toBe(true);
    expect(androidReleaseSchema.safeParse({ ...release, url: "http://example.com/campusos.apk" }).success).toBe(false);
    expect(androidReleaseSchema.safeParse({ ...release, sha256: null }).success).toBe(false);
  });
});
