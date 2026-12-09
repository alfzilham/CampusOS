import { EmailDeliveryError, type EmailSendResult, type EmailService } from "./email-service";

/** Used in production until a sending domain and API key exist; features that need email stay behind flags. */
export class DisabledEmailService implements EmailService {
  async send(): Promise<EmailSendResult> {
    throw new EmailDeliveryError("disabled", false);
  }
}
