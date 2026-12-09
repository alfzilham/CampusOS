import { assertSendable, EmailDeliveryError, type EmailMessage, type EmailSendResult, type EmailService } from "./email-service";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export class ResendEmailService implements EmailService {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly timeoutMs = 8000,
  ) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    assertSendable(message);
    let response: Response;
    try {
      response = await this.fetchImpl(RESEND_ENDPOINT, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: this.from, to: [message.to], subject: message.subject, html: message.html, text: message.text }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new EmailDeliveryError("unavailable", true);
    }

    if (response.ok) {
      const body = (await response.json().catch(() => null)) as { id?: unknown } | null;
      return { id: typeof body?.id === "string" ? body.id : null };
    }
    // 4xx (bad/blocked recipient, validation) will not succeed on retry; 429 and 5xx may.
    const retryable = response.status === 429 || response.status >= 500;
    throw new EmailDeliveryError(retryable ? "unavailable" : "rejected", retryable);
  }
}
