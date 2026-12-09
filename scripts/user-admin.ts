import nextEnv from "@next/env";
import { PrismaPg } from "@prisma/adapter-pg";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { randomBytes, randomUUID } from "node:crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { createAuthOptions } from "../src/server/auth-options";
import { serverEnvSchema } from "../src/server/env-schema";

type Role = "student" | "assistant" | "lecturer" | "admin";
type Command = "create" | "set-password" | "set-role";

const command = process.argv[2];
if (process.argv.includes("--help") || process.argv.includes("-h")) {
  const help: Record<Command, string> = {
    create: "Usage: npm run user:create -- --name <name> --email <email> --role <student|assistant|lecturer|admin> [--username <username>]\nCreate an account. Name, email, and role are required; username is optional.",
    "set-password": "Usage: npm run user:set-password -- --user-id <id>\nReset a user's password and revoke active sessions.",
    "set-role": "Usage: npm run user:set-role -- --user-id <id> --role <student|assistant|lecturer|admin>\nAssign a supported account role.",
  };
  console.info(help[command as Command] ?? "Usage: npm run user:create|user:set-password|user:set-role -- --help");
  process.exit(0);
}

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const env = serverEnvSchema.parse(process.env);
if (env.CAMPUSOS_DEMO_MODE || !env.DATABASE_URL) {
  throw new Error("Account administration requires CAMPUSOS_DEMO_MODE=false and DATABASE_URL.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 2 }) });
const auth = betterAuth({ ...createAuthOptions(env), database: prismaAdapter(prisma, { provider: "postgresql" }) });

function argsFor(command: Command) {
  const args = new Map<string, string>();
  const input = process.argv.slice(3);
  for (let i = 0; i < input.length; i += 1) {
    const key = input[i];
    if (!key.startsWith("--") || args.has(key)) throw new Error("Use unique --key value arguments.");
    const value = input[i + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for ${key}.`);
    args.set(key, value);
    i += 1;
  }
  const required = command === "create" ? ["--name", "--email", "--role"] : command === "set-password" ? ["--user-id"] : ["--user-id", "--role"];
  const allowed = command === "create" ? new Set([...required, "--username"]) : new Set(required);
  for (const key of args.keys()) if (!allowed.has(key)) throw new Error(`Unknown option ${key}.`);
  for (const key of required) if (!args.has(key)) throw new Error(`Missing required option ${key}.`);
  return args;
}

function roleValue(value: string | undefined): Role {
  if (value === "student" || value === "assistant" || value === "lecturer" || value === "admin") return value;
  throw new Error("Role must be student, assistant, lecturer or admin.");
}

function temporaryPassword() {
  return randomBytes(32).toString("base64url");
}

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") return "An account already uses that email or username.";
  if (error instanceof Error && /not found/i.test(error.message)) return "The requested user was not found.";
  if (error instanceof Error && /must be|missing|required|unknown option|use unique|invalid/i.test(error.message)) return error.message;
  return "Account operation failed. Check the database connection and arguments.";
}

async function createUser() {
  const args = argsFor("create");
  const name = args.get("--name")!.trim();
  const email = args.get("--email")!.trim().toLowerCase();
  const username = args.get("--username")?.trim();
  const role = roleValue(args.get("--role"));
  if (!name || name.length > 120) throw new Error("Name must contain 1 to 120 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email is invalid.");
  if (username && !/^[a-zA-Z0-9._-]{3,30}$/.test(username)) throw new Error("Username must be 3 to 30 letters, digits, dots, underscores, or hyphens.");

  const password = temporaryPassword();
  const context = await auth.$context;
  const hashedPassword = await context.password.hash(password);
  const id = randomUUID();
  await prisma.$transaction(async (tx) => {
    await tx.user.create({ data: { id, name, email, emailVerified: false, role, ...(username ? { username, displayUsername: username } : {}) } });
    await tx.account.create({ data: { id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hashedPassword } });
  });
  console.info(`Created user ${id}. Temporary password (show this once): ${password}`);
}

async function setPassword() {
  const args = argsFor("set-password");
  const userId = args.get("--user-id")!;
  const context = await auth.$context;
  const user = await context.internalAdapter.findUserById(userId);
  if (!user) throw new Error("User not found.");
  const password = temporaryPassword();
  const hashedPassword = await context.password.hash(password);
  await prisma.$transaction(async (tx) => {
    const account = await tx.account.findFirst({ where: { userId, providerId: "credential" }, select: { id: true } });
    if (account) await tx.account.update({ where: { id: account.id }, data: { password: hashedPassword } });
    else await tx.account.create({ data: { id: randomUUID(), accountId: userId, providerId: "credential", userId, password: hashedPassword } });
    await tx.session.deleteMany({ where: { userId } });
  });
  console.info(`Password reset for user ${userId}. Temporary password (show this once): ${password}`);
}

async function setRole() {
  const args = argsFor("set-role");
  const userId = args.get("--user-id")!;
  const role = roleValue(args.get("--role"));
  const result = await prisma.user.updateMany({ where: { id: userId }, data: { role } });
  if (result.count === 0) throw new Error("User not found.");
  console.info(`Updated role for user ${userId} to ${role}.`);
}

async function main() {
  if (command === "create") await createUser();
  else if (command === "set-password") await setPassword();
  else if (command === "set-role") await setRole();
  else throw new Error("Choose user:create, user:set-password, or user:set-role.");
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
