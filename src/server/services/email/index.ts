import "server-only";
import { getServerEnv } from "../../env";
import { ConsoleEmailService } from "./console-adapter";
import { DisabledEmailService } from "./disabled-adapter";
import { FileEmailService } from "./file-adapter";
import type { EmailService } from "./email-service";
import { ResendEmailService } from "./resend-adapter";

let instance: EmailService | undefined;

/** Resend when configured; console outside production; disabled in production without a key. */
export function getEmailService(): EmailService {
  if (instance) return instance;
  const env = getServerEnv();
  if (env.CAMPUSOS_E2E && env.CAMPUSOS_EMAIL_SINK_FILE && env.NODE_ENV !== "production") instance = new FileEmailService(env.CAMPUSOS_EMAIL_SINK_FILE);
  else if (env.RESEND_API_KEY && env.CAMPUSOS_EMAIL_FROM) instance = new ResendEmailService(env.RESEND_API_KEY, env.CAMPUSOS_EMAIL_FROM);
  else if (env.NODE_ENV === "production") instance = new DisabledEmailService();
  else instance = new ConsoleEmailService();
  return instance;
}
