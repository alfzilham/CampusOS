export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  /** Provider message id when available. Never contains recipient data. */
  id: string | null;
}

export interface EmailService {
  send(message: EmailMessage): Promise<EmailSendResult>;
}

/** Thrown for any delivery failure. The message is generic so recipients and content never reach logs. */
export class EmailDeliveryError extends Error {
  constructor(readonly reason: "disabled" | "rejected" | "unavailable", readonly retryable: boolean) {
    super(`Email delivery failed: ${reason}`);
    this.name = "EmailDeliveryError";
  }
}

const ADDRESS = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/;

export function isValidEmailAddress(value: string): boolean {
  return value.length <= 254 && ADDRESS.test(value);
}

/** Rejects malformed recipients and header injection before any adapter sees the message. */
export function assertSendable(message: EmailMessage): void {
  if (!isValidEmailAddress(message.to)) throw new EmailDeliveryError("rejected", false);
  if (/[\r\n]/.test(message.subject) || message.subject.length === 0 || message.subject.length > 200) {
    throw new EmailDeliveryError("rejected", false);
  }
}
