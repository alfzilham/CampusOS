import { oauthProvider } from "@better-auth/oauth-provider";
import { jwt, username } from "better-auth/plugins";
import { getApiResource, type ServerEnv } from "./env-schema";

export function createAuthOptions(env: ServerEnv) {
  const resource = getApiResource(env.BETTER_AUTH_URL);

  return {
    appName: "CampusOS",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/v1/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(env.BETTER_AUTH_URL).origin],
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: {
          type: "string" as const,
          required: false,
          defaultValue: "student",
          input: false,
        },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database" as const,
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-in/username": { window: 60, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: "campusos",
      useSecureCookies: env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: env.NODE_ENV === "production",
      },
    },
    plugins: [
      username({
        usernameValidator: (value) => /^[a-zA-Z0-9._-]{3,30}$/.test(value),
      }),
      jwt(),
      oauthProvider({
        loginPage: "/login",
        consentPage: "/consent",
        allowDynamicClientRegistration: false,
        grantTypes: ["authorization_code", "refresh_token"],
        scopes: ["openid", "profile", "offline_access", "profile:read", "tasks:read", "schedule:read", "notifications:read", "notifications:write", "academic:read"],
        resources: [{
          identifier: resource,
          allowedScopes: ["profile:read", "tasks:read", "schedule:read", "notifications:read", "notifications:write", "academic:read"],
          accessTokenTtl: 600,
          refreshTokenTtl: 2_592_000,
        }],
        accessTokenExpiresIn: 600,
        refreshTokenExpiresIn: 2_592_000,
        clientRegistrationRequirePKCE: true,
        clientRegistrationDefaultApplicationType: "native",
      }),
    ],
  };
}
