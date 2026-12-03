import { betterAuth } from "better-auth";
import { createAuthOptions } from "./auth-options";
import { serverEnvSchema } from "./env-schema";

// Better Auth CLI reads this config to generate its Prisma models and plugin tables.
const env = serverEnvSchema.parse(process.env);
export const auth = betterAuth(createAuthOptions(env));
