import { describe, expect, it } from "vitest";
import { serverEnvSchema } from "./env-schema";
import { buildPublicConfig } from "./public-config";

const base = {
  CAMPUSOS_DEMO_MODE: "false", NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
  DATABASE_URL: "postgresql://x:y@localhost:5432/z", DIRECT_URL: "postgresql://x:y@localhost:5432/z",
  BETTER_AUTH_SECRET: "test-only-auth-secret-with-at-least-32-characters",
};

describe("public config", () => {
  it("keeps sign-up closed in production until flag, email and captcha exist", () => {
    const closed = serverEnvSchema.parse({ ...base, NODE_ENV: "production", BETTER_AUTH_URL: "https://c.example.id" });
    expect(buildPublicConfig(closed)).toEqual({ signupEnabled: false, turnstileSiteKey: null, allowedEmailDomains: ["ac.id"] });
    const open = serverEnvSchema.parse({ ...base, NODE_ENV: "production", BETTER_AUTH_URL: "https://c.example.id", CAMPUSOS_FLAGS: "signup", RESEND_API_KEY: "k", CAMPUSOS_EMAIL_FROM: "a@b.id", TURNSTILE_SECRET_KEY: "s", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site" });
    expect(buildPublicConfig(open)).toMatchObject({ signupEnabled: true, turnstileSiteKey: "site" });
  });

  it("never exposes secrets", () => {
    const env = serverEnvSchema.parse({ ...base, NODE_ENV: "development", TURNSTILE_SECRET_KEY: "super-secret", RESEND_API_KEY: "rk" });
    expect(JSON.stringify(buildPublicConfig(env))).not.toMatch(/super-secret|rk/);
  });

  it("is off in demo mode", () => {
    const demo = serverEnvSchema.parse({ NODE_ENV: "development", CAMPUSOS_DEMO_MODE: "true", NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "true" });
    expect(buildPublicConfig(demo).signupEnabled).toBe(false);
  });
});
