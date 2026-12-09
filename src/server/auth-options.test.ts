import { describe, expect, it } from "vitest";
import { createAuthOptions } from "./auth-options";
import { serverEnvSchema } from "./env-schema";

function envFor(nodeEnv: "development" | "production") {
  return serverEnvSchema.parse({
    NODE_ENV: nodeEnv,
    CAMPUSOS_DEMO_MODE: "false",
    NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
    DATABASE_URL: "postgresql://campusos:campusos@localhost:5432/campusos",
    DIRECT_URL: "postgresql://campusos:campusos@localhost:5432/campusos",
    BETTER_AUTH_SECRET: "test-only-auth-secret-with-at-least-32-characters",
    BETTER_AUTH_URL: nodeEnv === "production" ? "https://campusos.example.edu" : "http://localhost:3000",
  });
}

describe("Better Auth production configuration", () => {
  it("derives the base URL and trusted origin from BETTER_AUTH_URL", () => {
    const options = createAuthOptions(envFor("production"));
    expect(options.baseURL).toBe("https://campusos.example.edu");
    expect(options.trustedOrigins).toEqual(["https://campusos.example.edu"]);
  });

  it("keeps public sign-up disabled and sets explicit session lifetimes", () => {
    const options = createAuthOptions(envFor("production"));
    expect(options.emailAndPassword.disableSignUp).toBe(true);
    expect(options.session).toEqual({ expiresIn: 7 * 24 * 60 * 60, updateAge: 24 * 60 * 60 });
  });

  it("sets secure HttpOnly SameSite=Lax cookies only in production", () => {
    const production = createAuthOptions(envFor("production"));
    expect(production.advanced.useSecureCookies).toBe(true);
    expect(production.advanced.defaultCookieAttributes).toEqual({ httpOnly: true, sameSite: "lax", secure: true });

    const development = createAuthOptions(envFor("development"));
    expect(development.advanced.useSecureCookies).toBe(false);
    expect(development.advanced.defaultCookieAttributes).toEqual({ httpOnly: true, sameSite: "lax", secure: false });
  });

  it("stores rate limits in the database and applies lower per-login limits", () => {
    const options = createAuthOptions(envFor("production"));
    expect(options.rateLimit).toMatchObject({ enabled: true, storage: "database", window: 60, max: 100 });
    expect(options.rateLimit.customRules).toMatchObject({
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-in/username": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 3 },
    });
  });
});
