import { describe, expect, it } from "vitest";
import { serverEnvSchema } from "./env-schema";

describe("serverEnvSchema", () => {
  it("accepts explicitly matched demo flags without database credentials in development", () => {
    const result = serverEnvSchema.safeParse({
      NODE_ENV: "development",
      CAMPUSOS_DEMO_MODE: "true",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "true",
    });

    expect(result.success).toBe(true);
  });

  it("rejects demo mode in production", () => {
    const result = serverEnvSchema.safeParse({
      NODE_ENV: "production",
      CAMPUSOS_DEMO_MODE: "true",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "true",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(expect.objectContaining({
        path: ["CAMPUSOS_DEMO_MODE"],
        message: "CAMPUSOS_DEMO_MODE must be false in production.",
      }));
    }
  });

  it("accepts the blank optional seed user placeholder from .env.example", () => {
    const result = serverEnvSchema.safeParse({
      CAMPUSOS_DEMO_MODE: "true",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "true",
      CAMPUSOS_SEED_USER_ID: "",
      CAMPUSOS_MOBILE_REDIRECT_URI: "",
    });

    expect(result.success).toBe(true);
  });

  it("rejects mismatched browser and server demo flags", () => {
    const result = serverEnvSchema.safeParse({
      CAMPUSOS_DEMO_MODE: "true",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
    });

    expect(result.success).toBe(false);
  });

  it("requires runtime and direct database URLs plus an auth secret outside demo mode", () => {
    const result = serverEnvSchema.safeParse({
      CAMPUSOS_DEMO_MODE: "false",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(expect.arrayContaining([
        "DATABASE_URL",
        "DIRECT_URL",
        "BETTER_AUTH_SECRET",
      ]));
    }
  });

  it("requires HTTPS for production server mode", () => {
    const result = serverEnvSchema.safeParse({
      NODE_ENV: "production",
      CAMPUSOS_DEMO_MODE: "false",
      NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
      DATABASE_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      DIRECT_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      BETTER_AUTH_SECRET: "a-secure-test-secret-with-more-than-32-characters",
      BETTER_AUTH_URL: "http://campusos.example.edu",
    });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some((issue) => issue.path[0] === "BETTER_AUTH_URL")).toBe(true);
  });
});
