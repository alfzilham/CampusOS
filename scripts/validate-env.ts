import { serverEnvSchema } from "../src/server/env-schema";

const production = process.argv.includes("--production");
const result = serverEnvSchema.safeParse({
  ...process.env,
  ...(production ? { NODE_ENV: "production" } : {}),
});

if (!result.success) {
  const details = result.error.issues.map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`).join("; ");
  console.error(`Invalid CampusOS environment: ${details}`);
  process.exitCode = 1;
} else {
  console.info("CampusOS environment is valid.");
}
