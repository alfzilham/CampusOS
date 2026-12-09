import { assertSendable, type EmailMessage, type EmailSendResult, type EmailService } from "./email-service";

/** Development/preview adapter. Logs only the recipient domain and subject, never addresses or bodies. */
export class ConsoleEmailService implements EmailService {
  constructor(private readonly log: (line: string) => void = (line) => console.info(line)) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    assertSendable(message);
    const domain = message.to.split("@")[1];
    this.log(JSON.stringify({ event: "email.console", toDomain: domain, subject: message.subject }));
    return { id: null };
  }
}
