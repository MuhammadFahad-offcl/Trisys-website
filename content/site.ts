import type { VisibleField } from "@/lib/inquiry-fields";
import type { BudgetRange, FieldError, InquiryType, Service } from "@/lib/schema";
import type { InquiryErrorCode } from "@/types/api";

import { PLACEHOLDER } from "./placeholder";

/**
 * All visible copy for the site, taken verbatim from design/design_final.html
 * unless an owner decision (docs/IMPLEMENTATION_PLAN.md §9) says otherwise.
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
  skipLink: "Skip to content",
} as const;

export const footerCopy = {
  blurb:
    "International B2B systems and AI engineering agency helping founders and COOs eliminate operational bottlenecks.",
  columns: {
    capabilities: "Capabilities",
    company: "Company",
    connect: "Connect",
  },
  capabilities: [
    "AI Automations",
    "RAG & LLM Applications",
    "AI Agents & Triage",
    "Data & Web/App Systems",
  ],
  company: {
    howWeHelp: "How We Help",
    workflow: "Delivery Workflow",
    caseStudies: "Case Studies",
    impact: "Business Impact",
  },
  connect: {
    bookCall: "Book a 30-minute call",
    inquiryForm: "Client Inquiry Form",
    // Backed by ARD §6.3 (auto-reply confirms "the 1-business-day promise").
    responseTime: "1-Business-Day Response",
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
  caseStudies: "Case Studies",
  process: "Process",
  impact: "Impact",
} as const;

export const commonCopy = {
  opensInNewTab: "(opens in a new tab)",
} as const;

// ============================================================== Page sections
// Copy below is verbatim from design/design_final.html (line refs in comments).
// PLACEHOLDER marks every ARD §9 item that must be confirmed before launch.

export type Pillar = "Systems" | "Innovation" | "Delivery";

export const heroCopy = {
  // l. 301. role="status" removed (ARD §8.2): it is a static label.
  badge: "International B2B Systems & AI Engineering · Live Architecture",
  heading: "Save time and money on the work that slows you down.", // l. 306
  body: "We solve real operational bottlenecks and build reliable systems—combining AI automations, LLM applications, RAG chatbots, AI agents, data pipelines, and web/app engineering to drive measurable business impact.", // l. 310
  primaryCta: "Book a 30-minute call", // l. 315
  secondaryCta: "See how it works", // l. 319 (now → #workflow, owner Q13)
  stats: [
    { value: "3–6 wks", label: "First system in production" }, // l. 325
    {
      // Owner Q5: reads "Typical target: 30–65%"; same range as the Impact card.
      prefix: "Typical target:",
      value: PLACEHOLDER(
        "30–65%",
        "ARD §9: hero stat is a target, back it with data before launch",
      ),
      label: "Manual ops hours reclaimed",
    },
    { value: "24/7", label: "Monitored data & AI pipelines" }, // l. 333
  ],
  diagram: {
    cardTitle: "Active System Architecture", // l. 346
    // Owner Q6: telemetry is decoration, labelled "Illustrative".
    illustrativeLabel: "Illustrative",
    telemetry: ["Pipeline Active · 99.98%", "RAG Index Synced · 18ms", "Agents Running · 0 Errors"], // l. 1084–1088
    svgLabel:
      "TRISYS three-piece geometric system diagram connecting Systems, Innovation, and Delivery", // l. 353
    labels: ["01. SYSTEMS", "02. INNOVATION", "03. DELIVERY"], // l. 401–403
    footerLeft: "Three pieces, one system", // l. 407
    footerRight: "60° Architecture", // l. 408
  },
} as const;

export const tickerCopy = {
  // The design's aria-label "Core capabilities stream" sat on a plain div;
  // it now names a region (ARD §8.2 ticker ARIA fix).
  label: "Core capabilities stream",
  // Accessible names of the pause/play button (owner Q10). It also pauses the hero.
  pause: "Pause animations",
  play: "Play animations",
  items: [
    { text: "AI AUTOMATIONS", accent: true },
    { text: "LLM APPLICATIONS", accent: false },
    { text: "RAG CHATBOTS", accent: true },
    { text: "AI AGENTS", accent: false },
    { text: "DATA ENGINEERING", accent: true },
    { text: "WEB & APP SYSTEMS", accent: false },
    { text: "TIME & COST ROI", accent: true },
  ], // l. 420–426
} as const;

export const pillarsCopy = {
  eyebrow: "Three pieces, one system", // l. 455
  heading: "Built to remove operational friction at scale", // l. 458
  body: "Every engagement combines core engineering, applied AI, and disciplined production delivery so your team sees measurable ROI—not isolated prototypes.", // l. 461
  cards: [
    {
      pillar: "Systems",
      body: "Eliminate slow manual workflows and fragmented data. Built with workflow automation, data engineering, and web/app platforms.",
      bullets: [
        "End-to-end workflow automation",
        "Unified data engineering & ETL",
        "Custom internal web & app platforms",
      ],
      footerLabel: "Core Infrastructure",
      number: "01",
    },
    {
      pillar: "Innovation",
      body: "Turn scattered knowledge and repetitive support/ops tasks into fast, accurate execution. Built with RAG chatbots, LLM applications, and AI agents.",
      bullets: [
        "Enterprise RAG knowledge chatbots",
        "Domain-specific LLM applications",
        "Autonomous ops & triage AI agents",
      ],
      footerLabel: "Applied Intelligence",
      number: "02",
    },
    {
      pillar: "Delivery",
      body: "Ship production-ready systems tied to real hours saved, lower cost, and dependable scaling.",
      bullets: [
        // Owner Q7: "Audited security" wording removed (design l. 538).
        "Security & role permissions",
        "Measurable cost & SLA benchmarks",
        "Full team handoff & documentation",
      ],
      footerLabel: "Production Ready",
      number: "03",
    },
  ],
} as const;

export const workflowCopy = {
  eyebrow: "Active Delivery Workflow", // l. 575
  heading: "How we solve problems in action", // l. 578
  body: "Click any stage or let live simulation cycle through how we apply AI automations, LLM apps, RAG chatbots, AI agents, data pipelines, and web/app builds for real ROI.", // l. 581
  toggleOn: "Auto-Cycle: ON",
  toggleOff: "Auto-Cycle: OFF",
  steps: [
    {
      number: "01",
      title: "01 Audit bottleneck & cost",
      body: "We map manual handoffs, data silos, and support queues to quantify hours lost and pinpoint where automation or an AI agent pays back fastest.",
      // The design labels step 1 "Active Stage" whatever is selected (l. 601, 1197–1203).
      badge: "Active Stage",
      meta: "Week 1 · Discovery",
      icon: "arrow",
    },
    {
      number: "02",
      title: "02 Architect & ship the system",
      body: "We engineer production RAG chatbots, LLM workflows, data pipelines, and internal web/app tools integrated directly into your existing stack.",
      badge: "Build Phase",
      meta: "Weeks 2–5 · Engineering",
      icon: "arrow",
    },
    {
      number: "03",
      title: "03 Track time saved & ROI",
      body: "Every deployment ships with live telemetry, error monitoring, and SLA benchmarks so leadership can verify hours saved and cost reduction.",
      badge: "ROI Tracking",
      meta: "Ongoing · Production",
      icon: "verified",
    },
  ],
} as const;

const exampleCase = (value: string) =>
  PLACEHOLDER(value, "ARD §9: example case-study figure, replace with a real project");

export const caseStudiesCopy = {
  eyebrow: "Case Studies", // l. 668
  heading: "Selected work & real problems solved", // l. 671
  filterLabel: "Filter case studies by pillar",
  filterAll: "All",
  // Screen-reader announcement after filtering (implementation plan §4, item 21).
  filterStatus: (count: number) => `Showing ${count} case ${count === 1 ? "study" : "studies"}`,
  stackLabel: "Stack used",
  // Owner Q3: labelled on every card while these are examples.
  exampleLabel: "Example engagement",
  readMore: "Read case study", // hidden until case-study pages exist (owner Q4)
  cards: [
    {
      pillar: "Systems",
      outcome: exampleCase("42 hrs/wk saved"),
      title: exampleCase("Automated Multi-Region Order Reconciliation"),
      body: exampleCase(
        "Replaced manual spreadsheet cross-checking across 14 warehouses with an event-driven data pipeline and exception queue.",
      ),
      stack: "Python ETL · PostgreSQL · Workflow Automation",
      build: "4-wk build",
      href: undefined,
    },
    {
      pillar: "Innovation",
      outcome: exampleCase("68% faster triage"),
      title: exampleCase("Grounded RAG Assistant & Triage Agent"),
      body: exampleCase(
        "Connected technical documentation, Jira history, and account tier rules into a verified response agent for support leads.",
      ),
      stack: "RAG Chatbot · LLM Agent · Vector DB · Jira API",
      build: "5-wk build",
      href: undefined,
    },
    {
      pillar: "Delivery",
      outcome: exampleCase("$180k/yr saved"),
      title: exampleCase("Client Onboarding & Document Extraction"),
      body: exampleCase(
        "Built a custom web portal with LLM document parsing and human-in-the-loop approval, cutting onboarding lag by 4x.",
      ),
      stack: "Web Platform · Document LLM · RBAC · Audit Log",
      build: "6-wk build",
      href: undefined,
    },
  ],
} as const;

const impactFigure = (value: string) =>
  PLACEHOLDER(value, "ARD §9: impact statistic, verify with client data before launch");

export const impactCopy = {
  // "Verified" is a claim while the figures are unverified (ARD §9).
  eyebrow: PLACEHOLDER("Verified Benchmarks", "ARD §9: 'Verified' only once the figures are real"),
  heading: "Measurable business impact", // l. 777
  placeholderNote: PLACEHOLDER(
    "[Placeholder — verify with client stats]", // l. 790
    "Remove from the impact section once its figures are verified",
  ),
  stats: [
    {
      // Owner Q5: same range as the hero stat (design had 40–65%).
      value: { from: 30, to: 65, prefix: "", suffix: "%" },
      display: impactFigure("30–65%"),
      title: "Reduction in manual ops hours",
      body: "Across recurring data entry, reconciliation, and internal triage workflows.",
      tone: "navy",
    },
    {
      value: { to: 150, prefix: "$", suffix: "k+" },
      display: impactFigure("$150k+"),
      title: "Annualized operational savings",
      body: "Average yearly cost avoided per core system deployed into production.",
      tone: "navy",
    },
    {
      value: { from: 3, to: 6, prefix: "", suffix: " wks" },
      display: impactFigure("3–6 wks"),
      title: "Time to production delivery",
      body: "From bottleneck audit to live, monitored system with full team handoff.",
      tone: "forest",
    },
  ],
} as const;

export const ctaBandCopy = {
  eyebrow: "Direct Architecture Review", // l. 834
  heading: "Cut operational waste and give your team back hundreds of hours every quarter.", // l. 837
  cta: "Book a 30-minute call", // l. 842
} as const;

export const contactCopy = {
  eyebrow: "International Client Inquiry", // l. 866
  heading: "Tell us what slows your team down", // l. 869
  body: PLACEHOLDER(
    "Share the operational bottleneck, manual workflow, or system gap you want to solve. A senior systems architect—never a junior sales rep—will review your note.",
    "ARD §9: promise ('a senior systems architect will review'), keep only if the team will deliver it",
  ), // l. 872
  responseTitle: "We respond within 1 business day", // l. 879 (ARD §6.3)
  responseBody: "Direct scheduling across North America, UK, EU, and APAC time zones.", // l. 880
  emailLabel: "Direct Email", // l. 888
  coverageLabel: "Engagement Coverage", // l. 895
  coverage: "Remote-first B2B delivery · US, Europe, Middle East & APAC", // l. 896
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

/** Budget ranges of the inquiry form, also used in the team email. Same ranges as intelliov.com. */
export const budgetLabels: Record<BudgetRange, string> = {
  "under-5k": "Under $5k",
  "5k-15k": "$5k–$15k",
  "15k-50k": "$15k–$50k",
  "50k-plus": "$50k+",
  unsure: "Not sure yet",
};

/** Rows saved before the form changed (migration 0003) keep these values; the email shows them. */
export const legacyBudgetLabels: Record<string, string> = {
  "15k-30k-4w": "$15k–$30k · 3–4 weeks",
  "30k-60k-6w": "$30k–$60k · 4–6 weeks",
  "60k-plus-8w": "$60k+ · Multi-system roadmap",
};

export const inquiryTypeLabels: Record<InquiryType, string> = {
  general: "General question",
  quotation: "Project quotation",
  consultation: "Book a consultation",
};

/** What TRISYS builds, as the hero lists it, plus an escape hatch. */
export const serviceLabels: Record<Service, string> = {
  "rag-chatbots": "Enterprise RAG knowledge chatbots",
  "llm-applications": "Domain-specific LLM applications",
  "ai-agents": "Autonomous ops & triage AI agents",
  other: "Something else",
};

const replyPromise = PLACEHOLDER(
  "A senior TRISYS architect will reply within 1 business day.", // l. 966
  "ARD §9: promise, keep only if the team will deliver it",
);

/** Inquiry form (design l. 903–969; consent, errors and booking link from ARD §6.2). */
export const inquiryFormCopy = {
  noScript: "This form needs JavaScript. Please email us instead:", // owner Q18
  optional: "(optional)",
  fields: {
    fullName: { label: "Full Name", placeholder: "Elena Rostova" },
    workEmail: { label: "Work Email", placeholder: "elena@company.com" },
    company: { label: "Company / Website", placeholder: "northstarlogistics.com" },
    inquiryType: { label: "What can we help with?" },
    service: { label: "Service", placeholder: "Select a service" },
    budgetTimeline: { label: "Estimated budget", placeholder: "Prefer not to say" },
    problem: {
      label: "What bottleneck or problem do you want to solve?",
      placeholder:
        "Describe the manual process, disconnected data, or support load costing your team time...",
    },
  },
  consent: "I agree to TRISYS contacting me about this inquiry.",
  consentPolicyPrefix: "See",
  privacyPolicy: "Privacy Policy",
  honeypot: "Leave this field empty",
  submit: "Send inquiry",
  sending: "Sending…",
  note: "NDA available prior to technical discovery.", // l. 958, kept by owner Q7
  errors: {
    fullName: {
      required: "Please enter your full name.",
      too_short: "Please enter at least 2 characters.",
      too_long: "Please use 120 characters or fewer.",
    },
    workEmail: {
      required: "Please enter your work email.",
      invalid: "Please enter a valid email address, like name@company.com.",
      too_long: "Please use 254 characters or fewer.",
    },
    company: { too_long: "Please use 200 characters or fewer." },
    inquiryType: { invalid: "Please choose one of the options." },
    service: { invalid: "Please choose one of the options." },
    budgetTimeline: { invalid: "Please choose one of the options." },
    problem: {
      required: "Please describe the problem you want to solve.",
      too_short: "Please add a little more detail (at least 20 characters).",
      too_long: "Please use 4,000 characters or fewer.",
    },
    consent: { required: "Please tick this box so that we can contact you." },
  } satisfies Record<VisibleField, Partial<Record<FieldError, string>>>,
  errorFallback: "Please check this field.",
  success: `Inquiry received. ${replyPromise}`, // l. 966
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
    title: "TRISYS — Systems & Innovation", // design <title>
    description:
      "International B2B systems and AI engineering agency helping founders and COOs eliminate operational bottlenecks.",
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
              "your name, work email, what you want help with and description of the problem, and, if you give them, your company, the service you are interested in and your estimated budget",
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
