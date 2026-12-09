import { appendFile } from "node:fs/promises";
import { assertSendable, type EmailMessage, type EmailSendResult, type EmailService } from "./email-service";

/** End-to-end test sink: appends messages as JSON lines. Only ever constructed outside production (see index.ts and env schema). */
export class FileEmailService implements EmailService {
  constructor(private readonly path: string) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    assertSendable(message);
    await appendFile(this.path, `${JSON.stringify({ to: message.to, subject: message.subject, text: message.text })}\n`, "utf8");
    return { id: null };
  }
}
