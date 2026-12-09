import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, it, vi } from "vitest";
import { createAuthOptions } from "./auth-options";
import { serverEnvSchema } from "./env-schema";

function makeAuth(extra: Record<string, string> = {}) {
  const env = serverEnvSchema.parse({
    NODE_ENV: "development",
    CAMPUSOS_DEMO_MODE: "false",
    NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
    DATABASE_URL: "postgresql://x:y@localhost:5432/z",
    DIRECT_URL: "postgresql://x:y@localhost:5432/z",
    BETTER_AUTH_SECRET: "test-only-auth-secret-with-at-least-32-characters",
    BETTER_AUTH_URL: "http://localhost:3000",
    CAMPUSOS_FLAGS: "signup",
    ...extra,
  });
  const sent: { to: string; url: string }[] = [];
  const resets: { to: string; url: string }[] = [];
  const db: Record<string, unknown[]> = { user: [], session: [], account: [], verification: [], jwks: [], rateLimit: [] };
  const options = createAuthOptions(env, {
    sendVerificationEmail: async ({ user, url }) => { sent.push({ to: user.email, url }); },
    sendResetPassword: async ({ user, url }) => { resets.push({ to: user.email, url }); },
    runInBackground: (task) => { void task; },
    isUserDisabled: async (userId) => db.user.some((row) => (row as { id: string; disabledAt?: Date | null }).id === userId && Boolean((row as { disabledAt?: Date | null }).disabledAt)),
  });
  const auth = betterAuth({ ...options, database: memoryAdapter(db), rateLimit: { enabled: false } } as never);
  return { auth, sent, resets, db };
}

const body = (email: string, extra: object = {}) => ({ name: "Budi", email, password: "a-long-password-123", ...extra });

describe("self-service sign-up policy", () => {
  it("is disabled in production until the signup flag, email and captcha are configured", () => {
    const env = serverEnvSchema.parse({
      NODE_ENV: "production", CAMPUSOS_DEMO_MODE: "false", NEXT_PUBLIC_CAMPUSOS_DEMO_MODE: "false",
      DATABASE_URL: "postgresql://x:y@localhost:5432/z", DIRECT_URL: "postgresql://x:y@localhost:5432/z",
      BETTER_AUTH_SECRET: "test-only-auth-secret-with-at-least-32-characters", BETTER_AUTH_URL: "https://campusos.example.edu",
      CAMPUSOS_FLAGS: "signup", RESEND_API_KEY: "k", CAMPUSOS_EMAIL_FROM: "a@b.id",
    });
    expect(createAuthOptions(env).emailAndPassword.disableSignUp).toBe(true);
  });

  it("rejects non-campus email domains", async () => {
    const { auth, sent } = makeAuth();
    await expect(auth.api.signUpEmail({ body: body("budi@gmail.com") as never })).rejects.toMatchObject({ statusCode: 400 });
    await expect(auth.api.signUpEmail({ body: body("budi@evilac.id") as never })).rejects.toMatchObject({ statusCode: 400 });
    expect(sent).toHaveLength(0);
  });

  it("creates an unverified student and sends a verification email", async () => {
    const { auth, sent, db } = makeAuth();
    await auth.api.signUpEmail({ body: body("budi@student.ui.ac.id") as never });
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].to).toBe("budi@student.ui.ac.id");
    expect(db.user[0]).toMatchObject({ role: "student", emailVerified: false });
    await expect(auth.api.signInEmail({ body: { email: "budi@student.ui.ac.id", password: "a-long-password-123" } })).rejects.toMatchObject({ statusCode: 403 });
  });

  it("ignores a caller-supplied role: everyone registers as student", async () => {
    const { auth, db } = makeAuth();
    await auth.api.signUpEmail({ body: body("budi@ui.ac.id", { role: "admin" }) as never }).catch(() => undefined);
    expect(db.user.every((row) => (row as { role: string }).role === "student")).toBe(true);
  });

  it("answers a duplicate sign-up like a new one and sends no mail", async () => {
    const { auth, sent } = makeAuth();
    const first = await auth.api.signUpEmail({ body: body("budi@ui.ac.id") as never });
    await vi.waitFor(() => expect(sent).toHaveLength(1));
    const second = await auth.api.signUpEmail({ body: body("budi@ui.ac.id") as never });
    expect(Object.keys(second).sort()).toEqual(Object.keys(first).sort());
    expect(Object.keys(second.user ?? {}).sort()).toEqual(Object.keys(first.user ?? {}).sort());
    expect(sent).toHaveLength(1);
  });

  it("answers password-reset requests identically for unknown and known addresses", async () => {
    const { auth, resets } = makeAuth();
    await auth.api.signUpEmail({ body: body("budi@ui.ac.id") as never });
    const known = await auth.api.requestPasswordReset({ body: { email: "budi@ui.ac.id", redirectTo: "http://localhost:3000/reset-password" } });
    const unknown = await auth.api.requestPasswordReset({ body: { email: "nobody@ui.ac.id", redirectTo: "http://localhost:3000/reset-password" } });
    expect(unknown).toEqual(known);
    await vi.waitFor(() => expect(resets.map((r) => r.to)).toEqual(["budi@ui.ac.id"]));
  });
});

describe("disabled accounts", () => {
  it("cannot start a session once disabled", async () => {
    const { auth, db } = makeAuth();
    await auth.api.signUpEmail({ body: body("budi@ui.ac.id") as never });
    const row = db.user[0] as { emailVerified: boolean; disabledAt?: Date | null };
    row.emailVerified = true;
    await expect(auth.api.signInEmail({ body: { email: "budi@ui.ac.id", password: "a-long-password-123" } })).resolves.toBeDefined();
    row.disabledAt = new Date();
    await expect(auth.api.signInEmail({ body: { email: "budi@ui.ac.id", password: "a-long-password-123" } })).rejects.toMatchObject({ statusCode: 403 });
  });
});
