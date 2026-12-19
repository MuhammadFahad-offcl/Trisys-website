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
