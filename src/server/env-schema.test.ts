import { describe, expect, it } from "vitest";
import { serverEnvSchema } from "./env-schema";

describe("serverEnvSchema", () => {
  it("refuses the removed demo mode with a clear message", () => {
    const result = serverEnvSchema.safeParse({ NODE_ENV: "development", CAMPUSOS_DEMO_MODE: "true",
      DATABASE_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      DIRECT_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      BETTER_AUTH_SECRET: "a-secure-test-secret-with-more-than-32-characters",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(expect.objectContaining({ path: ["CAMPUSOS_DEMO_MODE"], message: expect.stringContaining("removed in v2.0.0") }));
    }
  });

  it("accepts the blank optional placeholders from .env.example", () => {
    const result = serverEnvSchema.safeParse({
      DATABASE_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      DIRECT_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      BETTER_AUTH_SECRET: "a-secure-test-secret-with-more-than-32-characters",
      CAMPUSOS_SEED_USER_ID: "",
      CAMPUSOS_MOBILE_REDIRECT_URI: "",
    });

    expect(result.success).toBe(true);
  });

  it("requires runtime and direct database URLs plus an auth secret always", () => {
    const result = serverEnvSchema.safeParse({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path[0])).toEqual(expect.arrayContaining([
        "DATABASE_URL",
        "DIRECT_URL",
        "BETTER_AUTH_SECRET",
      ]));
    }
  });

  it("requires HTTPS in production", () => {
    const result = serverEnvSchema.safeParse({
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      DIRECT_URL: "postgresql://user:pass@example.neon.tech/campusos?sslmode=require",
      BETTER_AUTH_SECRET: "a-secure-test-secret-with-more-than-32-characters",
      BETTER_AUTH_URL: "http://campusos.example.edu",
    });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some((issue) => issue.path[0] === "BETTER_AUTH_URL")).toBe(true);
  });
});
