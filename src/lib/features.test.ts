import { describe, expect, it } from "vitest";
import { demoOnlyFeatures, isFeatureAvailable } from "./features";

describe("demo-only feature gates", () => {
  it("keeps fixture-backed features available in demo mode", () => {
    for (const feature of Object.keys(demoOnlyFeatures) as (keyof typeof demoOnlyFeatures)[]) {
      expect(isFeatureAvailable(feature, true)).toBe(true);
    }
  });

  it("blocks every fixture-backed feature in server mode", () => {
    for (const feature of Object.keys(demoOnlyFeatures) as (keyof typeof demoOnlyFeatures)[]) {
      expect(isFeatureAvailable(feature, false)).toBe(false);
    }
  });

  it("covers the modules without server APIs", () => {
    expect(Object.keys(demoOnlyFeatures)).toEqual(expect.arrayContaining([
      "attendance", "assistantAttendance", "assistantSchedule", "news", "rps", "contract", "explore", "chat", "media",
    ]));
  });
});
