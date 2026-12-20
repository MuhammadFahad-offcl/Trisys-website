/** Client for mailbox-server.mjs, which collects the emails the app sends to Resend. */

export const MAILBOX_PORT = Number(process.env.MAILBOX_PORT ?? 3120);
export const MAILBOX_URL = `http://127.0.0.1:${MAILBOX_PORT}/`;

export interface Mail {
  to: string;
  reply_to?: string;
  subject: string;
  text: string;
}

export const emptyMailbox = () => fetch(MAILBOX_URL, { method: "DELETE" });
export const readMailbox = async () => (await (await fetch(MAILBOX_URL)).json()) as Mail[];
