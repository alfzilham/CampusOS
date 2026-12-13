import { describe, expect, it } from "vitest";
import { FEATURE_FLAGS, getFlagState, isFlagEnabled } from "./feature-flags";

const email = { RESEND_API_KEY: "k", CAMPUSOS_EMAIL_FROM: "CampusOS <a@b.id>" };
const captcha = { TURNSTILE_SECRET_KEY: "s" };
const storage = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k" };

describe("feature flags", () => {
  it("are all off in production when unset", () => {
    for (const flag of FEATURE_FLAGS) expect(isFlagEnabled(flag, { NODE_ENV: "production" })).toBe(false);
  });

  it("are all on outside production when unset", () => {
    for (const flag of FEATURE_FLAGS) expect(isFlagEnabled(flag, { NODE_ENV: "development" })).toBe(true);
  });

  it("enable only listed flags, ignoring whitespace and unknown names", () => {
    const env = { NODE_ENV: "production", CAMPUSOS_FLAGS: " media , bogus", ...storage };
    expect(isFlagEnabled("media", env)).toBe(true);
    expect(isFlagEnabled("chat", env)).toBe(false);
  });

  it("supports a wildcard", () => {
    expect(isFlagEnabled("chat", { NODE_ENV: "production", CAMPUSOS_FLAGS: "*" })).toBe(true);
  });

  it("fails closed when sign-up lacks email delivery", () => {
    expect(getFlagState("signup", { NODE_ENV: "production", CAMPUSOS_FLAGS: "signup" })).toEqual({ enabled: false, reason: "missing-email" });
    expect(isFlagEnabled("signup", { NODE_ENV: "production", CAMPUSOS_FLAGS: "signup", ...email, ...captcha })).toBe(true);
    expect(getFlagState("signup", { NODE_ENV: "production", CAMPUSOS_FLAGS: "signup", ...email })).toEqual({ enabled: false, reason: "missing-captcha" });
  });

  it("fails closed when media lacks storage", () => {
    expect(getFlagState("media", { NODE_ENV: "production", CAMPUSOS_FLAGS: "media" })).toEqual({ enabled: false, reason: "missing-storage" });
    expect(isFlagEnabled("media", { NODE_ENV: "production", CAMPUSOS_FLAGS: "media", ...storage })).toBe(true);
  });
});
