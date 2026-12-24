import type { VisibleField } from "@/lib/inquiry-fields";
import type { BudgetRange, FieldError, InquiryType, Service } from "@/lib/schema";
import type { InquiryErrorCode } from "@/types/api";

import { PLACEHOLDER } from "./placeholder";

/**
 * All visible copy for the site. Rewritten for trades, contractors and B2B service
 * businesses on 24 December 2026 (docs/IMPLEMENTATION_PLAN.md §10).
 * Kept in one typed module so it can be translated later (Arabic, v2).
 */

export const brand = {
  name: "TRISYS",
  tagline: "SYSTEMS & INNOVATION",
  email: "hello@trisys.solutions",
} as const;

export const headerCopy = {
  primaryNavLabel: "Primary",
  bookCall: "Book a call",
  // Disclosure pattern: the name stays constant; aria-expanded carries the state.
  menuToggle: "Toggle navigation menu",
  mobileNavLabel: "Mobile",
  quickContactLabel: "Quick contact",
  callOrWhatsApp: "Call / WhatsApp",
  bookCallShort: "Book a Call",
  skipLink: "Skip to content",
} as const;

export const footerCopy = {
  blurb:
    "Practical systems that help trades, contractors and B2B service businesses book more jobs and spend less time on admin.",
  columns: {
    capabilities: "What We Do",
    company: "Company",
    connect: "Connect",
  },
  capabilities: [
    "Missed-Call Text-Back",
    "Booking & WhatsApp Assistants",
    "Quote & Invoice Follow-Ups",
    "Mobile-Friendly Websites",
  ],
  company: {
    howWeHelp: "How We Help",
    workflow: "Our Process",
    caseStudies: "Examples",
    impact: "Results",
  },
  connect: {
    bookCall: "Book a 30-minute call",
    inquiryForm: "Send a Message",
    // Backed by ARD §6.3 (auto-reply confirms "the 1-business-day promise").
    responseTime: "Reply within 1 business day",
  },
  copyright: PLACEHOLDER(
    "© 2026 TRISYS Systems & Innovation. All rights reserved.",
    "ARD §9: add the registered company name once registration is done",
  ),
  legal: {
    privacy: "Privacy Policy",
    terms: "Terms",
  },
  legalNavLabel: "Legal",
  footerNavLabel: "Footer",
} as const;

export const navCopy = {
  howWeHelp: "How We Help",
  caseStudies: "Examples",
  process: "Process",
  impact: "Results",
} as const;

export const commonCopy = {
  opensInNewTab: "(opens in a new tab)",
} as const;

// ============================================================== Page sections
// PLACEHOLDER marks every ARD §9 item that must be confirmed before launch.

/** A number we aim for, not one we have measured. The copy around it must say so. */
const target = (value: string) =>
  PLACEHOLDER(value, "Target, not a measured result: confirm the team can stand behind it");
const example = (value: string) =>
  PLACEHOLDER(value, "Example project, not a real client: replace with a real one");
const freeOffer = (value: string) =>
  PLACEHOLDER(value, "Offer: confirm that the first call and audit are free");

export type Pillar = "Systems" | "Innovation" | "Delivery";

export const heroCopy = {
  // role="status" removed (ARD §8.2): it is a static label.
  badge: "For trades, contractors & B2B service businesses",
  heading: "Stop losing jobs to missed calls and slow quotes.",
  body: "We set up simple systems that text back missed callers, chase your quotes, book jobs and take care of repetitive admin. You get more work booked and fewer evenings lost to paperwork.",
  primaryCta: "Book a 30-minute call",
  secondaryCta: "See how it works", // → #workflow, owner Q13
  stats: [
    { value: target("60 sec"), label: "Target missed-call reply" },
    { value: target("24/7"), label: "Booking and messages" },
    { value: target("3–6 wks"), label: "Typical time to go live" },
  ],
  diagram: {
    // Says that the messages below are made up, as "Illustrative" did before (owner Q6).
    cardTitle: "Example day",
    telemetry: [
      "Missed call · Texted back",
      "Quote sent · Follow-up set",
      "New enquiry · Job booked",
    ],
    svgLabel:
      "TRISYS three-piece geometric system diagram connecting Systems, Innovation, and Delivery",
    labels: ["01. SYSTEMS", "02. INNOVATION", "03. DELIVERY"],
    footerLeft: "Three pieces, one system",
    footerRight: "Built around you",
  },
} as const;

export const tickerCopy = {
  // Names a region (ARD §8.2 ticker ARIA fix).
  label: "What we set up",
  // Accessible names of the pause/play button (owner Q10). It also pauses the hero.
  pause: "Pause animations",
  play: "Play animations",
  items: [
    { text: "MISSED-CALL TEXT-BACK", accent: true },
    { text: "ONLINE BOOKING", accent: false },
    { text: "WHATSAPP & SMS ASSISTANTS", accent: true },
    { text: "QUOTE FOLLOW-UPS", accent: false },
    { text: "AUTOMATIC INVOICING", accent: true },
    { text: "MOBILE-FRIENDLY WEBSITES", accent: false },
    { text: "LESS ADMIN", accent: true },
  ],
} as const;

export const pillarsCopy = {
  eyebrow: "Three pieces, one system",
  heading: "More jobs booked, less time on admin",
  body: "We connect the way customers reach you, the way you quote and the way you get paid, so nothing slips through while you are on a job.",
  cards: [
    {
      pillar: "Systems",
      body: "Catch every enquiry and keep each job moving, from first call to paid invoice, without retyping the same details.",
      bullets: [
        "Missed-call text-back",
        "Automatic quote follow-ups",
        "Invoices and payment reminders",
      ],
      footerLabel: "Runs in the background",
      number: "01",
    },
    {
      pillar: "Innovation",
      body: "Give customers a quick answer at any hour. Smart assistants handle common questions and booking, and pass anything tricky to you.",
      bullets: [
        "24/7 online booking",
        "WhatsApp and SMS assistants",
        "Instant replies to common questions",
      ],
      footerLabel: "Answers day and night",
      number: "02",
    },
    {
      pillar: "Delivery",
      body: "We build it, connect it to the tools you already use, and show your team how it works. No technical knowledge needed.",
      bullets: [
        "Fast, mobile-friendly websites",
        "Setup and testing done for you",
        "Simple training and written guides",
      ],
      footerLabel: "Ready to use",
      number: "03",
    },
  ],
} as const;

export const workflowCopy = {
  eyebrow: "Our Process",
  heading: "From first call to up and running",
  body: "Three clear steps. You always know what is being built, what it costs and what it should save you.",
  toggleOn: "Auto-play: On",
  toggleOff: "Auto-play: Off",
  steps: [
    {
      number: "01",
      title: "Find what is costing you jobs",
      body: "We look at how calls, quotes, bookings and invoices work today, then show you where work is being lost and what to fix first.",
      badge: freeOffer("Free audit"),
      meta: "Week 1 · Audit",
      icon: "arrow",
    },
    {
      number: "02",
      title: "Build it around your tools",
      body: "We set up your text-backs, booking, follow-ups or website, connect them to your phone, calendar and invoicing, and test everything with you.",
      badge: "Build",
      meta: "Weeks 2–5 · Build and test",
      icon: "arrow",
    },
    {
      number: "03",
      title: "Track the jobs and hours",
      body: "You get a simple view of calls caught, quotes chased and jobs booked. We keep an eye on the system and fix problems.",
      badge: "Results",
      meta: "Ongoing · Support",
      icon: "verified",
    },
  ],
} as const;

export const caseStudiesCopy = {
  eyebrow: "Example Projects",
  heading: "What this looks like for a business like yours",
  filterLabel: "Filter example projects",
  filterAll: "All",
  // Screen-reader announcement after filtering (implementation plan §4, item 21).
  filterStatus: (count: number) => `Showing ${count} ${count === 1 ? "example" : "examples"}`,
  stackLabel: "What we set up",
  // Owner Q3: on every card while these are not real clients.
  exampleLabel: "Example",
  cta: "Get this for my business", // → the inquiry form
  cards: [
    {
      pillar: "Systems",
      outcome: example("Fewer lost jobs"),
      title: example("Plumbing & electrical: missed calls recovered"),
      body: example(
        "Calls ring out while the team is on site. Each missed caller now gets a text straight away, with a link to describe the job and pick a time.",
      ),
      stack: "Missed-call text-back · Online booking · Job alerts",
    },
    {
      pillar: "Innovation",
      outcome: example("Faster quotes"),
      title: example("Carpentry & contracting: quotes that chase themselves"),
      body: example(
        "Quotes were written at night and rarely chased. An assistant now collects job details and photos, follows up on every quote and books the site visit.",
      ),
      stack: "WhatsApp assistant · Quote follow-ups · Shared calendar",
    },
    {
      pillar: "Delivery",
      outcome: example("Less admin"),
      title: example("B2B services: new clients set up without the paperwork"),
      body: example(
        "Staff copied client details between emails, forms and invoices. One online form now collects everything once, and the team simply checks and approves it.",
      ),
      stack: "Client sign-up form · Automatic invoices · Reminders",
    },
  ],
} as const;

export const impactCopy = {
  // Targets, never "results we achieved", until there is client data (ARD §9).
  eyebrow: "What We Aim For",
  heading: "Results you can see in your week",
  stats: [
    {
      value: { from: 40, to: 65, prefix: "", suffix: "%" },
      display: target("40–65%"),
      title: "Less time on repetitive admin",
      body: "On tasks like typing up details, chasing quotes and sending invoices.",
      note: "Target range, depends on your workload",
      tone: "navy",
    },
    {
      value: { to: 60, prefix: "", suffix: " sec" },
      display: target("60 sec"),
      title: "To reply to a missed call",
      body: "An automatic text goes out while the customer still has their phone in hand.",
      note: "Target response time",
      tone: "navy",
    },
    {
      value: { from: 3, to: 6, prefix: "", suffix: " wks" },
      display: target("3–6 wks"),
      title: "From audit to up and running",
      body: "Including setup, testing and showing your team how to use it.",
      note: "Typical project length",
      tone: "forest",
    },
  ],
} as const;

export const ctaBandCopy = {
  eyebrow: freeOffer("Free 30-Minute Call"),
  heading: "Find out where you are losing jobs and hours, and what to fix first.",
  cta: "Book a 30-minute call",
} as const;

export const contactCopy = {
  eyebrow: "Get In Touch",
  heading: "Tell us what is slowing you down",
  body: PLACEHOLDER(
    "Missed calls, slow quotes, too much paperwork? Tell us in your own words. The people who build the systems will read your message, not a sales rep.",
    "ARD §9: promise about who reads the message, keep only if the team will deliver it",
  ),
  responseTitle: "We respond within 1 business day", // ARD §6.3
  responseBody: "We will find a call time that suits your working day.",
  phoneLabel: "Phone", // shown only with TRISYS_PHONE
  emailLabel: "Email",
  coverageLabel: "Where we work",
  coverage: "Remotely, with businesses in the US, Europe, Middle East & Asia-Pacific",
} as const;

export const teamCopy = {
  // ARD §9 "About / team": built behind FEATURE_TEAM=false (owner Q8).
  heading: "Who we are",
  // Owner supplies names, roles, photos and a short bio before enabling.
  members: [] as ReadonlyArray<{
    name: string;
    role: string;
    bio: string;
    photo?: { src: string; alt: string };
  }>,
} as const;

/** Budget ranges of the inquiry form, also used in the team email. */
export const budgetLabels: Record<BudgetRange, string> = {
  "under-1500": "Under $1,500",
  "1500-5000": "$1,500–$5,000",
  "5000-15000": "$5,000–$15,000",
  "15000-plus": "$15,000+",
  unsure: freeOffer("Not sure yet — free audit"),
};

/** Rows saved before migrations 0003 and 0004 keep these values; the email shows them. */
export const legacyBudgetLabels: Record<string, string> = {
  "15k-30k-4w": "$15k–$30k · 3–4 weeks",
  "30k-60k-6w": "$30k–$60k · 4–6 weeks",
  "60k-plus-8w": "$60k+ · Multi-system roadmap",
  "under-5k": "Under $5k",
  "5k-15k": "$5k–$15k",
  "15k-50k": "$15k–$50k",
  "50k-plus": "$50k+",
};

export const inquiryTypeLabels: Record<InquiryType, string> = {
  general: "General question",
  quotation: "Project quotation",
  consultation: "Book a consultation",
};

/** Merged in PR #18; the values are fixed by migration 0003. */
export const serviceLabels: Record<Service, string> = {
  "rag-chatbots": "Enterprise RAG knowledge chatbots",
  "llm-applications": "Domain-specific LLM applications",
  "ai-agents": "Autonomous ops & triage AI agents",
  other: "Something else",
};

const replyPromise = PLACEHOLDER(
  "We will reply within 1 business day.",
  "ARD §9: promise, keep only if the team will deliver it",
);

/** Inquiry form (consent, errors and booking link from ARD §6.2). */
export const inquiryFormCopy = {
  noScript: "This form needs JavaScript. Please email us instead:", // owner Q18
  optional: "(optional)",
  fields: {
    fullName: { label: "Full Name", placeholder: "Your name" },
    workEmail: { label: "Email", placeholder: "you@yourbusiness.com" },
    company: { label: "Business / Website", placeholder: "Your business name" },
    inquiryType: { label: "What can we help with?" },
    service: { label: "Service", placeholder: "Select a service" },
    budgetTimeline: { label: "Budget", placeholder: "Choose a range" },
    problem: {
      // Not "What do you need help with?": the first dropdown already asks that.
      label: "What is slowing you down?",
      placeholder:
        "For example: we miss calls when we are on site, and quotes take days to go out.",
    },
  },
  consent: "I agree to TRISYS contacting me about this inquiry.",
  consentPolicyPrefix: "See",
  privacyPolicy: "Privacy Policy",
  honeypot: "Leave this field empty",
  submit: "Send message",
  sending: "Sending…",
  note: "Need an NDA first? Just ask.",
  errors: {
    fullName: {
      required: "Please enter your full name.",
      too_short: "Please enter at least 2 characters.",
      too_long: "Please use 120 characters or fewer.",
    },
    workEmail: {
      required: "Please enter your email.",
      invalid: "Please enter a valid email address, like name@company.com.",
      too_long: "Please use 254 characters or fewer.",
    },
    company: { too_long: "Please use 200 characters or fewer." },
    inquiryType: { invalid: "Please choose one of the options." },
    service: { invalid: "Please choose one of the options." },
    budgetTimeline: { invalid: "Please choose one of the options." },
    problem: {
      required: "Please tell us what you need help with.",
      too_short: "Please add a little more detail (at least 20 characters).",
      too_long: "Please use 4,000 characters or fewer.",
    },
    consent: { required: "Please tick this box so that we can contact you." },
  } satisfies Record<VisibleField, Partial<Record<FieldError, string>>>,
  errorFallback: "Please check this field.",
  success: `Thanks, we have your message. ${replyPromise}`,
  skipTheWait: "Want to skip the wait?",
  bookNow: "Book a call now",
} as const;

/** Messages of the inquiry API, shown to the visitor by the form (not in the design). */
export const inquiryApiCopy: Record<InquiryErrorCode, string> = {
  invalid_request: `Something went wrong. Please try again, or email us at ${brand.email}.`,
  validation_failed: "Please check the highlighted fields and try again.",
  spam_check_failed: `We could not complete the spam check. Please try again, or email us at ${brand.email}.`,
  rate_limited: `You have already sent several inquiries. Please try again in an hour, or email us at ${brand.email}.`,
  server_error: `We could not send your inquiry. Please email us at ${brand.email}.`,
};

/** Auto-reply to the prospect (ARD §6.3; the design has no email). */
export const inquiryEmailCopy = {
  subject: "We received your inquiry",
  greeting: "Hello,",
  received: "Thank you for contacting TRISYS. We have received your inquiry.",
  promise: replyPromise,
  booking: "Want to skip the wait? Book a call now", // ARD §6.2
  notYou: "If you did not send this inquiry, you can ignore this email.",
} as const;

/** Titles and descriptions for search results and shared links. */
export const seoCopy = {
  home: {
    title: "TRISYS | Booking, Quote & Follow-Up Systems for Trades & B2B",
    description:
      "TRISYS helps trades, contractors and B2B service businesses catch missed calls, follow up on quotes, book more jobs and cut repetitive admin.",
  },
  privacy: {
    title: "Privacy Policy | TRISYS",
    description:
      "What personal data the TRISYS website collects, why, who processes it, how long it is kept, and how to have it deleted.",
  },
  terms: {
    title: "Terms | TRISYS",
    description: "The terms that apply when you use the TRISYS website and its inquiry form.",
  },
  notFound: {
    title: "Page not found | TRISYS",
    description: "This page does not exist on the TRISYS website.",
  },
  imageAlt: "TRISYS — Systems & Innovation",
} as const;

/** Where TRISYS works, for structured data. Same areas as `contactCopy.coverage`. */
export const areasServed = ["United States", "Europe", "Middle East", "Asia-Pacific"] as const;

export const notFoundCopy = {
  eyebrow: "Error 404",
  heading: "We can't find that page",
  body: "The address may be mistyped, or the page may have moved.",
  home: "Go to the home page",
  contact: "Contact us",
} as const;

export const consentCopy = {
  label: "Cookie consent",
  body: "We would like to use analytics to see which pages are useful. It loads only if you accept.",
  privacyLink: "Privacy Policy",
  accept: "Accept",
  reject: "Reject",
  settings: "Cookie settings",
} as const;

// ================================================================ Legal pages
// Written from what the site does (docs/ARD.md §6–§8). Everything that needs a lawyer or
// a fact about the company is a PLACEHOLDER in square brackets.

export interface LegalTerm {
  term: string;
  text: string;
}
/** A paragraph or a list. */
export type LegalBlock = string | { items: readonly (string | LegalTerm)[] };
export interface LegalSection {
  heading: string;
  blocks: readonly LegalBlock[];
}
export interface LegalDocument {
  heading: string;
  updated: string;
  notice: string;
  sections: readonly LegalSection[];
}

const legalUpdated = PLACEHOLDER(
  "Last updated: 20 December 2026",
  "Legal pages: set the date on which the approved text is published",
);
const legalNotice = PLACEHOLDER(
  "[Draft. The passages in square brackets must be completed, and the whole text reviewed by a lawyer, before launch.]",
  "Legal pages: remove once a lawyer has approved the text",
);
const companyDetails = PLACEHOLDER(
  "[Registered company name, registration number, country of registration and postal address]",
  "Legal pages: company details, once registration is done",
);

const privacyPlaceholders = {
  legalBasis: PLACEHOLDER(
    "[Legal basis, to be confirmed by a lawyer. Suggested: your consent for contacting you about your inquiry, and our legitimate interest in keeping the site and the form secure.]",
    "Privacy Policy: confirm the legal basis",
  ),
  retention: PLACEHOLDER(
    "[How long inquiries and the emails about them are kept when they do not lead to a project]",
    "Privacy Policy: decide the retention period for inquiries",
  ),
  mailbox: PLACEHOLDER(
    "[Provider of the hello@trisys.solutions mailbox]",
    "Privacy Policy: name the team's email provider",
  ),
  transfers: PLACEHOLDER(
    "[Safeguards for transfers outside the EU and UK, such as standard contractual clauses, to be confirmed for each provider]",
    "Privacy Policy: confirm the transfer safeguards in each provider's data processing agreement",
  ),
};

/** Which optional services this build uses, so that the policy never contradicts the site. */
export interface PrivacyOptions {
  analytics: boolean;
  consentBanner: boolean;
  /** The n8n webhook is set up. */
  automation: boolean;
}

/** Privacy Policy (audit item 1, ARD §8.5). */
export function privacyCopy(options: PrivacyOptions): LegalDocument {
  const when = <T>(condition: boolean, ...values: T[]) => (condition ? values : []);
  return {
    heading: "Privacy Policy",
    updated: legalUpdated,
    notice: legalNotice,
    sections: [
      {
        heading: "Who we are",
        blocks: [
          `TRISYS runs this website and decides how the personal data described here is used. ${companyDetails}`,
          `For any question about your data, email ${brand.email}.`,
        ],
      },
      {
        heading: "What we collect",
        blocks: [
          "When you send the inquiry form, we store:",
          {
            items: [
              "your name, email address, what you want help with and description of the problem, and, if you give them, your company, the service you are interested in and your estimated budget",
              "the fact that you agreed to be contacted, and when",
              "how you reached us: campaign tags in the link you followed, the referring website and the page you arrived on",
              "your country, derived from your IP address, and your browser's identification string",
              "a one-way hash of your IP address, used to limit repeated submissions. We do not store the IP address itself.",
            ],
          },
          "If you only visit the site, we do not store anything that identifies you. Our hosting provider processes your IP address to deliver the pages.",
          ...when(
            options.analytics,
            "We also count page views, clicks on our booking buttons and sent inquiries with Plausible Analytics. It uses no cookies, does not store your IP address, and cannot recognise you from one day to the next.",
          ),
        ],
      },
      {
        heading: "Why we use it",
        blocks: [
          "We use your inquiry to reply to you and discuss your project, and the information about how you reached us to learn which of our messages are useful. We use the IP hash and the spam check to keep the form from being abused.",
          privacyPlaceholders.legalBasis,
        ],
      },
      {
        heading: "Who processes it for us",
        blocks: [
          "We share your data only with the services that run this website and our communication:",
          {
            items: [
              {
                term: "Netlify",
                text: "hosts the website and handles the form. The form is processed on servers in the United States.",
              },
              {
                term: "Supabase",
                text: "stores inquiries in a database in Frankfurt, Germany.",
              },
              {
                term: "Resend",
                text: "delivers the email that tells us about your inquiry and the confirmation sent to you.",
              },
              {
                term: "Cloudflare Turnstile",
                text: "checks that the form is used by a person. It receives your IP address and information about your browser. It loads when you come near the form.",
              },
              {
                term: "Cal.com",
                text: "handles bookings. It receives data only if you follow a booking link, and its own privacy policy applies there.",
              },
              ...when(options.analytics, {
                term: "Plausible Analytics",
                text: "counts visits. Its servers are in the European Union.",
              }),
              ...when(options.automation, {
                term: "n8n",
                text: "passes your inquiry, without the IP hash, to our internal tools.",
              }),
              { term: "Email", text: privacyPlaceholders.mailbox },
            ],
          },
          `Some of these companies are based in, or process data in, the United States. ${privacyPlaceholders.transfers}`,
        ],
      },
      {
        heading: "Cookies and local storage",
        blocks: [
          "This website sets no cookies of its own.",
          ...when(
            options.consentBanner,
            "It stores one entry in your browser's local storage, trisys-consent, to remember whether you accepted analytics. Analytics loads only if you accept. You can change your choice at any time with the Cookie settings link at the bottom of every page.",
          ),
          "Cloudflare's spam check runs in its own frame and may use browser storage there, only for that check.",
        ],
      },
      {
        heading: "How long we keep it",
        blocks: [
          {
            items: [
              "Inquiries that we mark as spam are deleted automatically once they are 30 days old.",
              privacyPlaceholders.retention,
              "We delete your inquiry earlier if you ask us to.",
            ],
          },
        ],
      },
      {
        heading: "Your rights",
        blocks: [
          "Depending on where you live, you can ask us for a copy of your data, ask us to correct or delete it, object to how we use it, or withdraw your agreement to be contacted.",
          `Email ${brand.email} to do so. You can also complain to the data protection authority where you live.`,
        ],
      },
      {
        heading: "Changes to this policy",
        blocks: ["If we change this policy, we will publish the new version here with a new date."],
      },
    ],
  };
}

/** Terms (audit item 2). */
export const termsCopy: LegalDocument = {
  heading: "Terms",
  updated: legalUpdated,
  notice: legalNotice,
  sections: [
    {
      heading: "About these terms",
      blocks: [
        `These terms apply when you use the TRISYS website. ${companyDetails}`,
        "They do not cover project work, which has its own written agreement.",
      ],
    },
    {
      heading: "Inquiries and calls",
      blocks: [
        "Sending an inquiry or booking a call is free and commits neither of us to anything. Work starts only once we have both signed a written agreement.",
        "Please do not send confidential information through the form. If you need a non-disclosure agreement first, tell us in your inquiry.",
      ],
    },
    {
      heading: "Information on this website",
      blocks: [
        "The website describes our services in general terms. Figures such as time saved, cost saved, budgets and delivery times are targets or examples. They are not a promise of the result in your project.",
      ],
    },
    {
      heading: "Using the website",
      blocks: [
        "Please do not use the website to break the law, send spam, or try to disrupt it or get into parts of it that are not public.",
      ],
    },
    {
      heading: "Content and trademarks",
      blocks: [
        "The text, design and logo on this website belong to TRISYS or are used with permission. You may link to the website and quote short passages with a link. Please ask us before any other use.",
      ],
    },
    {
      heading: "Other websites",
      blocks: [
        "Our booking links lead to Cal.com, which has its own terms and privacy policy. We do not control other websites and are not responsible for their content.",
      ],
    },
    {
      heading: "Liability",
      blocks: [
        PLACEHOLDER(
          "[Limitation of liability, to be written by a lawyer for the country of registration]",
          "Terms: liability clause",
        ),
      ],
    },
    {
      heading: "Governing law",
      blocks: [
        PLACEHOLDER(
          "[Governing law and place of jurisdiction]",
          "Terms: depends on the country of registration",
        ),
      ],
    },
    {
      heading: "Changes and contact",
      blocks: [
        `If we change these terms, we will publish the new version here with a new date. Questions? Email ${brand.email}.`,
      ],
    },
  ],
};
