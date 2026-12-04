import { z } from "zod";
import androidReleaseJson from "../../public/downloads/android.json";

export const androidReleaseSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/),
  build: z.number().int().nonnegative(),
  minSupportedBuild: z.number().int().nonnegative(),
  releasedAt: z.string().datetime().nullable(),
  sizeBytes: z.number().int().positive().nullable(),
  sha256: z.string().regex(/^[a-f\d]{64}$/i).nullable(),
  url: z.string().url().refine((value) => value.startsWith("https://"), "Download URL must use HTTPS.").nullable(),
  notes: z.array(z.string().min(1)),
}).superRefine((release, context) => {
  const releaseDetails = [release.releasedAt, release.sizeBytes, release.sha256];
  if (release.url === null && releaseDetails.some((value) => value !== null)) {
    context.addIssue({ code: "custom", path: ["url"], message: "Unreleased builds must not include release details." });
  }
  if (release.url !== null && releaseDetails.some((value) => value === null)) {
    context.addIssue({ code: "custom", path: ["url"], message: "Downloadable builds need a date, size, and SHA-256." });
  }
  if (release.url !== null && release.minSupportedBuild > release.build) {
    context.addIssue({ code: "custom", path: ["minSupportedBuild"], message: "Minimum supported build cannot exceed the current build." });
  }
});

export type AndroidRelease = z.infer<typeof androidReleaseSchema>;

export const androidReleaseMetadata: AndroidRelease = androidReleaseSchema.parse(androidReleaseJson);
