import "server-only";

import {
  brand,
  budgetLabels,
  inquiryEmailCopy,
  inquiryTypeLabels,
  legacyBudgetLabels,
  serviceLabels,
} from "@/content/site";
import type { InquiryRow, NewInquiry, WaitingInquiry } from "@/types/inquiry";

import type { EmailContent } from "./service";

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);

/** Subjects are one line: control characters and line breaks become spaces. */
const singleLine = (value: string) => value.replace(/[\p{Cc}\s]+/gu, " ").trim();

const page = (body: string) =>
  `<!doctype html><html lang="en"><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1a1c1e">${body}</body></html>`;

/** The label of a stored value. An unknown one, such as a pre-0003 budget, is shown as stored. */
const labelFor = (labels: Readonly<Record<string, string>>, value: string | null | undefined) =>
  value ? (labels[value] ?? value) : undefined;

/** Team notification (ARD §6.3). `stored` is undefined when the database write failed. */
export function teamNotification({
  inquiry,
  stored,
  studioUrl,
}: {
  inquiry: NewInquiry;
  stored: InquiryRow | undefined;
  studioUrl: string | undefined;
}): EmailContent {
  const budget = labelFor({ ...legacyBudgetLabels, ...budgetLabels }, inquiry.budget_timeline);
  const inquiryType = labelFor(inquiryTypeLabels, inquiry.inquiry_type);
  const service = labelFor(serviceLabels, inquiry.service);
  const summary = [inquiry.full_name, inquiry.company, budget].filter(Boolean).join(" · ");
  const rows = Object.entries({
    Name: inquiry.full_name,
    Email: inquiry.work_email,
    Company: inquiry.company,
    "Help with": inquiryType,
    Service: service,
    Budget: budget,
    Problem: inquiry.problem,
    Consent: inquiry.consent ? "Yes" : "No",
    Country: inquiry.country,
    "UTM source": inquiry.utm_source,
    "UTM medium": inquiry.utm_medium,
    "UTM campaign": inquiry.utm_campaign,
    "UTM content": inquiry.utm_content,
    Referrer: inquiry.referrer,
    "Landing page": inquiry.landing_path,
    "User agent": inquiry.user_agent,
    "Row ID": stored?.id,
    Received: stored?.created_at,
    "Open in Supabase": stored && studioUrl,
  }).map(([label, value]) => [label, value || "—"] as const);
  // The write can also have succeeded without us hearing back, hence "check first".
  const warning = stored
    ? undefined
    : "The database did not confirm saving this inquiry. Check the inquiries table and add it by hand if it is missing.";

  return {
    subject: singleLine(`${stored ? "" : "[DB WRITE FAILED] "}New inquiry: ${summary}`),
    text: [...(warning ? [warning, ""] : []), ...rows.map((row) => row.join(": "))].join("\n"),
    html: page(
      (warning ? `<p><strong>${escapeHtml(warning)}</strong></p>` : "") +
        `<table cellpadding="6" style="border-collapse:collapse">${rows
          .map(
            ([label, value]) =>
              `<tr><th align="left" valign="top">${escapeHtml(label)}</th><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
          )
          .join("")}</table>`,
    ),
  };
}

/**
 * Daily reminder about inquiries still marked "new" (server/daily-maintenance.ts). It may
 * be the first email the team gets about one of them, so it says who to contact.
 */
export function waitingInquiriesReminder({
  total,
  oldest,
  studioUrl,
}: {
  total: number;
  oldest: readonly WaitingInquiry[];
  studioUrl: string | undefined;
}): EmailContent {
  const inquiries = total === 1 ? "1 inquiry is" : `${total} inquiries are`;
  const intro = [
    `${inquiries} still marked "new" more than 24 hours after arriving. The first email about it may never have reached you.`,
    "Check that someone has replied, then change the status in the Supabase inquiries table. This reminder repeats every day until you do.",
  ];
  const rows = oldest.map((row) =>
    singleLine(
      [row.created_at.slice(0, 10), row.full_name, row.work_email, row.company]
        .filter(Boolean)
        .join(" · "),
    ),
  );
  const hidden = total - rows.length;
  const more = hidden > 0 ? [`…and ${hidden} more.`] : [];
  const link = studioUrl ? [`Open in Supabase: ${studioUrl}`] : [];

  return {
    subject: `[ACTION NEEDED] ${inquiries} waiting for a reply`,
    text: [...intro, rows.map((row) => `- ${row}`).join("\n"), ...more, ...link].join("\n\n"),
    html: page(
      [
        ...intro.map((line) => `<p>${escapeHtml(line)}</p>`),
        `<ul>${rows.map((row) => `<li>${escapeHtml(row)}</li>`).join("")}</ul>`,
        ...[...more, ...link].map((line) => `<p>${escapeHtml(line)}</p>`),
      ].join(""),
    ),
  };
}

/**
 * Confirmation to the prospect (ARD §6.3). It repeats nothing the visitor typed:
 * anyone can enter someone else's address, and the form must not become a way to
 * send that person a chosen message from our domain.
 */
export function autoReply(bookingUrl: string | undefined): EmailContent {
  const { subject, greeting, received, promise, booking, notYou } = inquiryEmailCopy;
  const before = [greeting, received, promise];
  const after = [notYou, `${brand.name} · ${brand.email}`];
  const link = bookingUrl
    ? {
        text: [`${booking}: ${bookingUrl}`],
        html: [`<a href="${escapeHtml(bookingUrl)}">${escapeHtml(booking)}</a>`],
      }
    : { text: [], html: [] };
  return {
    subject,
    text: [...before, ...link.text, ...after].join("\n\n"),
    html: page(
      [...before.map(escapeHtml), ...link.html, ...after.map(escapeHtml)]
        .map((paragraph) => `<p>${paragraph}</p>`)
        .join(""),
    ),
  };
}
