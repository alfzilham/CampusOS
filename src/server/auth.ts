import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getServerEnv } from "./env";
import { createAuthOptions } from "./auth-options";
import { getPrisma } from "./db/prisma";
import { authDependencies } from "./auth-mail";

function createAuth(env: ReturnType<typeof getServerEnv>) {
  return betterAuth({
    ...createAuthOptions(env, authDependencies),
    database: prismaAdapter(getPrisma(), { provider: "postgresql" }),
  });
}

let authInstance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  if (authInstance) return authInstance;

  const env = getServerEnv();

  authInstance = createAuth(env);

  return authInstance;
}
