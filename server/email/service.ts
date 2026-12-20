import "server-only";

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

export interface EmailMessage extends EmailContent {
  to: string;
  replyTo?: string;
  /** The provider sends at most one email per key. */
  idempotencyKey: string;
}

/** Resolves once the provider has accepted the email; throws otherwise. */
export interface EmailService {
  send(message: EmailMessage): Promise<void>;
}
