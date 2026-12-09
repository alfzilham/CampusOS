import { policyFromEnv } from "./email-domain-policy";
import { getFlagState } from "./feature-flags";
import type { ServerEnv } from "./env-schema";

export interface PublicConfig {
  signupEnabled: boolean;
  turnstileSiteKey: string | null;
  allowedEmailDomains: string[];
}

/** Non-secret configuration the web and mobile clients need before sign-in. */
export function buildPublicConfig(env: ServerEnv): PublicConfig {
  return {
    signupEnabled: !env.CAMPUSOS_DEMO_MODE && getFlagState("signup", env).enabled,
    turnstileSiteKey: env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null,
    allowedEmailDomains: [...policyFromEnv(env).allowed],
  };
}
