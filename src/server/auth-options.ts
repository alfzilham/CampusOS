import { oauthProvider } from "@better-auth/oauth-provider";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { captcha, jwt, username } from "better-auth/plugins";
import { isAllowedCampusEmail, policyFromEnv } from "./email-domain-policy";
import { isFlagEnabled } from "./feature-flags";
import { getApiResource, type ServerEnv } from "./env-schema";
import { API_RESOURCE_SCOPES, OAUTH_SUPPORTED_SCOPES } from "./oauth-scopes";

interface MailUser { email: string; name: string }

/** Delivery callbacks are injected so this module stays free of server-only imports and is easy to test. */
export interface AuthDependencies {
  sendVerificationEmail?: (data: { user: MailUser; url: string }) => Promise<void>;
  sendResetPassword?: (data: { user: MailUser; url: string }) => Promise<void>;
  sendChangeEmailConfirmation?: (data: { user: MailUser; newEmail: string; url: string }) => Promise<void>;
  isUserDisabled?: (userId: string) => Promise<boolean>;
  /** Runs delivery after the response so timing does not reveal whether an account exists. */
  runInBackground?: (task: Promise<unknown>) => void;
}

const BAD_DOMAIN_MESSAGE = "Gunakan alamat email kampus dengan domain ac.id.";

export function createAuthOptions(env: ServerEnv, deps: AuthDependencies = {}) {
  const resource = getApiResource(env.BETTER_AUTH_URL);
  const domainPolicy = policyFromEnv(env);
  const signUpEnabled = isFlagEnabled("signup", env);
  // End-to-end runs hit the same endpoints many times from one address; the env schema forbids this in production.
  const limitScale = env.CAMPUSOS_E2E ? 100 : 1;
  const limit = (max: number) => ({ window: 60, max: max * limitScale });

  return {
    appName: "CampusOS",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/v1/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(env.BETTER_AUTH_URL).origin],
    emailAndPassword: {
      enabled: true,
      disableSignUp: !signUpEnabled,
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }: { user: MailUser; url: string }) => {
        await deps.sendResetPassword?.({ user, url });
      },
      // An existing address gets the same response as a new one; nothing is sent to avoid enumeration and spam.
      onExistingUserSignUp: async () => {},
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }: { user: MailUser; url: string }) => {
        await deps.sendVerificationEmail?.({ user, url });
      },
    },
    databaseHooks: {
      session: {
        create: {
          // Disabled accounts cannot start new sessions; existing ones are revoked when the account is disabled.
          before: async (session: { userId: string }) => {
            if (deps.isUserDisabled && (await deps.isUserDisabled(session.userId))) {
              throw new APIError("FORBIDDEN", { message: "Akun dinonaktifkan. Hubungi admin kampus." });
            }
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email" && ctx.path !== "/change-email") return;
        const body = ctx.body as { email?: unknown; newEmail?: unknown } | undefined;
        const candidate = ctx.path === "/sign-up/email" ? body?.email : body?.newEmail;
        if (typeof candidate !== "string" || !isAllowedCampusEmail(candidate, domainPolicy)) {
          throw new APIError("BAD_REQUEST", { message: BAD_DOMAIN_MESSAGE });
        }
      }),
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }: { user: MailUser; newEmail: string; url: string }) => {
          await deps.sendChangeEmailConfirmation?.({ user, newEmail, url });
        },
      },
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
      max: 100 * limitScale,
      customRules: {
        "/sign-in/email": limit(5),
        "/sign-in/username": limit(5),
        "/sign-up/email": limit(5),
        "/request-password-reset": limit(3),
        "/reset-password": limit(5),
        "/send-verification-email": limit(3),
        "/change-password": limit(5),
        "/change-email": limit(3),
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
      ...(deps.runInBackground ? { backgroundTasks: { handler: deps.runInBackground } } : {}),
    },
    plugins: [
      ...(env.TURNSTILE_SECRET_KEY
        ? [captcha({ provider: "cloudflare-turnstile" as const, secretKey: env.TURNSTILE_SECRET_KEY, endpoints: ["/sign-up/email", "/request-password-reset"] })]
        : []),
      username({
        usernameValidator: (value) => /^[a-zA-Z0-9._-]{3,30}$/.test(value),
      }),
      jwt(),
      oauthProvider({
        loginPage: "/login",
        consentPage: "/consent",
        allowDynamicClientRegistration: false,
        grantTypes: ["authorization_code", "refresh_token"],
        scopes: OAUTH_SUPPORTED_SCOPES,
        resources: [{
          identifier: resource,
          allowedScopes: API_RESOURCE_SCOPES,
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
