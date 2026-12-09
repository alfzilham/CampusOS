/**
 * Server feature flags for real (non-demo) features that need owner-provided setup or are still being built.
 * `CAMPUSOS_FLAGS` is a comma-separated list of enabled flags. Unset means: all off in production, all on elsewhere.
 * A flag that depends on missing infrastructure stays off even if listed, so a misconfiguration fails closed.
 */
export const FEATURE_FLAGS = ["signup", "roleRequests", "chat", "media", "news", "explore"] as const;
export type FeatureFlag = (typeof FEATURE_FLAGS)[number];

export interface FlagEnvironment {
  NODE_ENV?: string;
  CAMPUSOS_FLAGS?: string;
  RESEND_API_KEY?: string;
  CAMPUSOS_EMAIL_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

export type FlagState = { enabled: true } | { enabled: false; reason: "off" | "missing-email" | "missing-captcha" | "missing-storage" };

function emailConfigured(env: FlagEnvironment): boolean {
  return Boolean(env.RESEND_API_KEY && env.CAMPUSOS_EMAIL_FROM) || env.NODE_ENV !== "production";
}

function storageConfigured(env: FlagEnvironment): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) || env.NODE_ENV !== "production";
}

function listed(env: FlagEnvironment, flag: FeatureFlag): boolean {
  if (env.CAMPUSOS_FLAGS === undefined || env.CAMPUSOS_FLAGS.trim() === "") return env.NODE_ENV !== "production";
  const names = env.CAMPUSOS_FLAGS.split(",").map((name) => name.trim());
  return names.includes(flag) || names.includes("*");
}

export function getFlagState(flag: FeatureFlag, env: FlagEnvironment = process.env as FlagEnvironment): FlagState {
  if (!listed(env, flag)) return { enabled: false, reason: "off" };
  if ((flag === "signup" || flag === "roleRequests") && !emailConfigured(env)) return { enabled: false, reason: "missing-email" };
  if (flag === "signup" && env.NODE_ENV === "production" && !env.TURNSTILE_SECRET_KEY) return { enabled: false, reason: "missing-captcha" };
  if (flag === "media" && !storageConfigured(env)) return { enabled: false, reason: "missing-storage" };
  return { enabled: true };
}

export function isFlagEnabled(flag: FeatureFlag, env?: FlagEnvironment): boolean {
  return getFlagState(flag, env).enabled;
}
