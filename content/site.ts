import type { VisibleField } from "@/lib/inquiry-fields";
import type { BudgetTimeline, FieldError } from "@/lib/schema";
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
  placeholderNote: "[Placeholder — verify with client stats]", // l. 790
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

/** Budget options of the inquiry form (design l. 935–939), also used in the team email. */
export const budgetLabels: Record<BudgetTimeline, string> = {
  "15k-30k-4w": PLACEHOLDER("$15k–$30k · 3–4 weeks", "ARD §9: co-founders to confirm budgets"),
  "30k-60k-6w": PLACEHOLDER("$30k–$60k · 4–6 weeks", "ARD §9: co-founders to confirm budgets"),
  "60k-plus-8w": PLACEHOLDER(
    "$60k+ · Multi-system roadmap",
    "ARD §9: co-founders to confirm budgets",
  ),
  unsure: "Not sure yet — need architecture audit",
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
    budgetTimeline: { label: "Estimated budget / timeline", placeholder: "Select an estimate" },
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
