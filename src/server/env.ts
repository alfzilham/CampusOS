import "server-only";
import { serverEnvSchema } from "./env-schema";

const result = serverEnvSchema.safeParse(process.env);
if (!result.success) {
  const details = result.error.issues.map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`).join("; ");
  throw new Error(`Invalid CampusOS server environment: ${details}`);
}

const serverEnv = result.data;

/** Environment is validated when the server-only module loads. */
export function getServerEnv() { return serverEnv; }
