import { z } from "zod";

const booleanString = z.enum(["true", "false"]).default("false").transform((value) => value === "true");

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  CAMPUSOS_DEMO_MODE: booleanString,
  NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: booleanString,
  DATABASE_URL: z.string().url().optional(),
  DIRECT_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  CAMPUSOS_SEED_USER_ID: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  CAMPUSOS_MOBILE_CLIENT_ID: z.string().min(1).default("campusos-mobile"),
  CAMPUSOS_MOBILE_REDIRECT_URI: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  RESEND_API_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  CAMPUSOS_EMAIL_FROM: z.preprocess((value) => value === "" ? undefined : value, z.string().min(3).max(200).optional()),
  SUPABASE_URL: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
  SUPABASE_SERVICE_ROLE_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  CAMPUSOS_STORAGE_BUCKET: z.string().min(1).default("campusos-files"),
  CAMPUSOS_ALLOWED_EMAIL_DOMAINS: z.string().optional(),
  CAMPUSOS_EMAIL_DOMAIN_DENYLIST: z.string().optional(),
  TURNSTILE_SECRET_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  CAMPUSOS_E2E: booleanString,
  CAMPUSOS_EMAIL_SINK_FILE: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).optional()),
  CAMPUSOS_FLAGS: z.string().optional(),
  SENTRY_DSN: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
  SENTRY_ENVIRONMENT: z.preprocess((value) => value === "" ? undefined : value, z.string().min(1).max(64).optional()),
}).superRefine((env, context) => {
  if (env.CAMPUSOS_DEMO_MODE !== env.NEXT_PUBLIC_CAMPUSOS_DEMO_MODE) {
    context.addIssue({ code: "custom", path: ["NEXT_PUBLIC_CAMPUSOS_DEMO_MODE"], message: "The server and browser demo flags must match." });
  }

  if (env.CAMPUSOS_E2E && env.NODE_ENV === "production") {
    context.addIssue({ code: "custom", path: ["CAMPUSOS_E2E"], message: "CAMPUSOS_E2E must not be enabled in production." });
  }

  if (env.CAMPUSOS_DEMO_MODE && env.NODE_ENV === "production") {
    context.addIssue({ code: "custom", path: ["CAMPUSOS_DEMO_MODE"], message: "CAMPUSOS_DEMO_MODE must be false in production." });
  }

  if (!env.CAMPUSOS_DEMO_MODE && !env.DATABASE_URL) {
    context.addIssue({ code: "custom", path: ["DATABASE_URL"], message: "DATABASE_URL is required when demo mode is disabled." });
  }

  if (!env.CAMPUSOS_DEMO_MODE && !env.DIRECT_URL) {
    context.addIssue({ code: "custom", path: ["DIRECT_URL"], message: "DIRECT_URL is required when demo mode is disabled." });
  }

  if (!env.CAMPUSOS_DEMO_MODE && !env.BETTER_AUTH_SECRET) {
    context.addIssue({ code: "custom", path: ["BETTER_AUTH_SECRET"], message: "BETTER_AUTH_SECRET is required when demo mode is disabled." });
  }

  if (!env.CAMPUSOS_DEMO_MODE && env.NODE_ENV === "production" && new URL(env.BETTER_AUTH_URL).protocol !== "https:") {
    context.addIssue({ code: "custom", path: ["BETTER_AUTH_URL"], message: "BETTER_AUTH_URL must use HTTPS in production server mode." });
  }
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getApiResource(baseUrl: string) {
  return new URL("/api/v1", baseUrl).toString().replace(/\/$/, "");
}
