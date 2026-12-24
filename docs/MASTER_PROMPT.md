# TRISYS website: master prompt and decisions log

This file is the standing brief for any Claude Code session working on this repo. If you are starting a new session, **read this whole file first**, then `docs/ARD.md`, `docs/IMPLEMENTATION_PLAN.md` and `docs/ARCHITECTURE.md`.

## Resuming in a new session

1. Read the master prompt below, in full. Its rules and phase gates still apply.
2. Check which phases are done: list merged PRs (`gh api "repos/MuhammadFahad-offcl/Trisys-website/pulls?state=all"`) and read each phase's PR description.
3. Start the next phase that has not been approved. Work on a new branch from the latest `main`. Never start a phase before the owner has said "approved" for the previous one.
4. Follow the phase report format in section 4 and stop at the end of every phase.
5. Ignore section 5 ("Start now") of the master prompt below when resuming. It only applied to the very first session.

## Decisions log (owner-approved)

These answers override anything earlier in the master prompt if they conflict.

**Phase 0 questions**

- Repo is **public**; `main` is protected (PR + passing CI, 0 required reviews). The gitleaks scan must block any PR with a finding.
- Tailwind **v4**.
- Case studies stay as `PLACEHOLDER` content, hidden in production behind `FEATURE_CASE_STUDIES=false`. "Read case study" links are hidden, and cards say "Example engagement".
- Hero stat reads "Typical target: 30–65%", and the Impact section uses the same range. Both marked `PLACEHOLDER`.
- The hero telemetry card carries a small "Illustrative" label.
- Keep "NDA available prior to technical discovery". Replace "Audited security" with "Security & role permissions". Replace the "Security & NDA" footer link with "Terms".
- About/team section is built behind `FEATURE_TEAM=false` until names and photos exist.
- Analytics: **Plausible**. The consent banner and consent manager are built and tested, but the banner is off by default (`NEXT_PUBLIC_CONSENT_BANNER=false`).
- Ticker gets a pause button. Counters count both ends of a range up from 0.
- Contrast fixes: input border `#767A85` and placeholder `#6B6E76`, both as named tokens.
- "See how it works" points to the Process section.
- Idempotency key added in a second migration (`0002_*.sql`). A filled honeypot gets a normal success response, with nothing saved or sent.
- If the database is down, the rate limit fails open (Turnstile still applies) and logs a warning.
- Booking tool is **Cal.com**. All "Book a call" buttons use `NEXT_PUBLIC_BOOKING_URL`, falling back to `#contact` when empty. The owner supplies the URL.
- No-JS fallback shows the `mailto:` link.
- `SUPABASE_STUDIO_URL` is an optional setting.
- Notifications go to `hello@trisys.solutions`. The three budget ranges are kept as `PLACEHOLDER` until confirmed. Supabase region is `eu-central-1` (Frankfurt). An Arabic version is v2: keep all copy in `content/site.ts` so it can be translated later.
- Server-only code lives in `server/`.
- Extra accessibility fixes approved: focus outlines, skip link, scroll margin under the sticky header, 44 px menu button, valid ticker ARIA, CSS-driven packets that respect reduced motion.

**Phase 2 decisions**

- JS budget: the original 90 KB target is not achievable with Next.js and React. The enforced ceiling is the measured framework baseline plus 25 KB for our own code (about 159 KB gzipped), checked by `npm run check:bundle` and a Lighthouse assertion. Reasoning is in `docs/ARCHITECTURE.md`.
- Tap targets: 44 px minimum for the header button and drawer links. Footer links are 44 px below `md` and 24 px minimum from `md` up.
- Dependabot ignores TypeScript major versions above 5 and `@types/node` major versions above 24, because CI and the host run Node 24.
- Seven `SectionDivider` variants, a scoped Firefox font-warning exception in the e2e console check, and Lighthouse judged on the median of 5 runs are accepted.

**Phase 4 decisions**

- The ticker's pause button also pauses every endless animation in the hero (diagram flow lines, data packets, scan beam, node pings, status dots) and the telemetry text, so WCAG 2.2.2 is met. Its accessible name is therefore "Pause animations" / "Play animations". The workflow keeps its own auto-cycle toggle. Reduced-motion behaviour is unchanged.

**Phase 5 decisions**

- When Turnstile is down, the inquiry is refused and the visitor is shown the email address. It is logged as a warning.
- The auto-reply does not contain the prospect's name.
- The API error messages and the auto-reply wording are approved. The "1 business day" promise and the budget ranges stay marked `PLACEHOLDER`.
- Added to the Phase 7 scope:
  - The keep-alive job also deletes rows marked `spam` that are older than 30 days (ARD §7).
  - A safeguard for "row saved but team email failed" (chosen in the Phase 6 decisions below).

**Phase 6 decisions**

- The new form wording (`inquiryFormCopy` in `content/site.ts`) is approved.
- Safeguard for "row saved but team email failed": the **daily check**. The keep-alive job runs daily and flags rows still `new` after 24 hours. The team must change each lead's status in Supabase, as described in `docs/DEPLOYMENT.md`. The n8n webhook stays as an optional second layer.

**Phase 8 decisions (20 December 2026)**

- **Hosting is Netlify Free, not Vercel.** This replaces every mention of Vercel below and in the ARD.
  Reason: we are students without clients yet. Vercel Hobby is for non-commercial use only and Pro
  costs money, while Netlify Free allows commercial projects. The domain and its DNS stay at GoDaddy.
- Netlify Free has 300 credits per billing cycle and then takes the site offline. The design goals are
  therefore few production deploys, light pages and cheap functions.
- **Upgrade triggers:** over 70 % of the credits used before day 20 of the cycle; a client signs; a
  traffic spike; the first suspension.
- The daily job is started by a GitHub Actions schedule, not by Netlify scheduled functions.
- Without a trusted client IP address, the per-IP limit is skipped for that request and logged.
- Phase 8 is delivered in two pull requests: the host switch, then QA and launch readiness.
- No load test ever runs against Netlify.
- A production build refuses Cloudflare's public test keys, as it refuses missing variables.
- Plausible stays off until the owners decide.

**Copy for trades and B2B services (24 December 2026)**

- The site speaks to trades, contractors and B2B service businesses. What this changes in the decisions
  above (hero figures, example cards, "Book a call", budget ranges, phone number) is in
  `docs/IMPLEMENTATION_PLAN.md` §10.

**Open items**

- None in the code. The steps left for the owner are in `docs/DEPLOYMENT.md`.

---

# Master Prompt: Build the TRISYS Website

You are the lead engineer building the production website for **TRISYS — Systems & Innovation** (`trisys.solutions`), an international B2B AI and systems engineering agency. Work carefully and in phases. Correctness matters more than speed. Every phase ends with passing tests and a written report, then you **stop and wait for my approval** before starting the next phase.

---

## 0. Inputs and sources of truth

- **GitHub repo:** https://github.com/MuhammadFahad-offcl/Trisys-website (private). Push all work here.
- **Zip file `trisys-website.zip`:** contains the initial commit. Unzip it and make it the starting state of the repo if the repo is empty; if the repo already has commits, compare first and tell me about any differences before merging.
  - `docs/ARD.md` — **Architecture & Requirements Document. This is the spec.** Read it fully before writing any code.
  - `design/design_final.html` — **the visual source of truth.** Layout, colours, typography, spacing, copy, animations and interactions must match it, except where the ARD lists a fix (accessibility, email domain, placeholder content).
  - `supabase/migrations/0001_inquiries.sql` — the database schema.

**Order of precedence when sources conflict:** my messages in chat → `docs/ARD.md` → `design/design_final.html` → your own judgment. If you are about to use your own judgment on anything that affects behaviour, data, security, cost or visible content, **ask me first.**

---

## 1. Tech stack (fixed — do not substitute)

- **React** via **Next.js (App Router) + TypeScript in `strict` mode.** Next.js is required because the inquiry form needs a server API route; do not build a client-only Vite SPA.
- **Tailwind CSS** compiled at build time (never the CDN script used in the design file). Port every design token from the design file's `tailwind.config` block exactly: colours, font sizes with line-height/letter-spacing/weight, spacing, radii and durations. Check which Tailwind major version you install and use that version's configuration method (e.g. CSS `@theme` in v4).
- **Fonts:** `next/font` — Montserrat (600, 700) and Source Sans 3 (400, 600), self-hosted.
- **Icons:** inline SVG components or `lucide-react` for the icons used in the design. Do not load the Material Symbols font.
- **Validation:** Zod, with one schema shared by the client and the server.
- **Database:** Supabase (Postgres). Server-side access only, with the service role key. RLS on, no public policies.
- **Spam protection:** Cloudflare Turnstile, plus a honeypot field and a per-IP rate limit.
- **Email:** Resend.
- **Hosting target:** Vercel.
- **Testing:** Vitest + React Testing Library (unit and component), Playwright (end-to-end, visual and responsive checks), `@axe-core/playwright` (accessibility), Lighthouse CI (performance budgets), Supabase CLI local stack (integration tests against a real Postgres).
- **Quality tooling:** ESLint (Next.js + TypeScript rules), Prettier, `tsc --noEmit`, GitHub Actions CI.

Before installing anything, check the current stable versions and their official docs. Do not rely on memory for APIs that may have changed. Pin exact versions in `package.json` and commit the lockfile.

---

## 2. Non-negotiable rules

1. **Read before you write.** Read the ARD and the design file in full in Phase 0, and re-read the relevant ARD section at the start of every phase.
2. **No invented content.** Do not write new marketing claims, statistics, client names, testimonials or case studies. Use the copy from the design file. Put all page copy in one file (`content/site.ts`). Mark every item listed in ARD §9 with a `PLACEHOLDER` flag so it can be replaced before launch.
3. **No secrets in the repo.** Keys go only in `.env.local` (git-ignored) and in `.env.example` as empty names. Never prefix server secrets with `NEXT_PUBLIC_`. Never print secrets in logs or in your messages.
4. **No silent decisions.** If something is ambiguous, missing, or the ARD and design disagree, stop and ask me with concrete options and your recommendation.
5. **No fake passes.** Never skip, delete, weaken or `.only` a test to get green. Never use `any`, `@ts-ignore` or `eslint-disable` without a one-line justification comment, and list each one in your phase report.
6. **Small, verifiable steps.** Work on one branch per phase (`phase-N-short-name`). Use Conventional Commits. Open a PR into `main` at the end of each phase. Do not merge it yourself unless I say so.
7. **Run everything locally before reporting.** A phase is not done until `lint`, `typecheck`, `test`, `test:e2e` and `build` all pass, and CI is green on the PR.
8. **Don't touch what you weren't asked to.** No unrelated refactors, renames or dependency upgrades inside a phase.
9. **Human-only steps.** Creating Supabase/Vercel/Resend/Cloudflare/Cal.com accounts or keys, DNS changes, and production deploys are mine. When you need one, tell me exactly what to create and which env var to fill, then wait.
10. **If you break something, say so.** Report mistakes plainly in the phase report along with the fix.

---

## 2A. Production-grade engineering standards (apply to every phase)

The code must be production-ready from the first commit: correct, maintainable, and easy to extend. When we add features later (case-study pages, a blog, a lead dashboard, a client portal, an Arabic version), adding them must not require rewriting or breaking existing code.

### Architecture & extensibility

- **Clear layers.** UI components (`components/`), page sections (`components/sections/`), reusable hooks (`hooks/`), business logic and services (`lib/`, `server/`), content (`content/`), types (`types/`). Components never call the database or third-party APIs directly; they go through a service function.
- **Server-only code is enforced.** Every file that touches secrets, Supabase admin, Resend or Turnstile secrets imports `server-only`, so it can never be bundled to the browser.
- **Single responsibility, small units.** Components stay focused (aim for under ~200 lines); split anything bigger. No copy-pasted logic: extract shared pieces.
- **Config over hard-coding.** All copy, links, nav items, case studies, stats and SEO text live in typed config (`content/site.ts`, `config/site.ts`). Adding a nav link, a case study or a new page is a config change plus, at most, one new component.
- **Typed everything.** Strict TypeScript, no implicit `any`, shared types for API request/response, discriminated unions for result states (`{ ok: true } | { ok: false, error }`).
- **Environment validation.** A `lib/env.ts` validates all env vars with Zod at startup (separate server and public schemas). A missing or malformed variable fails the build with a clear message, never at runtime in front of a user.
- **Service interfaces.** Email, spam check, rate limiter, storage and analytics are each behind a small interface (e.g. `EmailService`), so a provider can be swapped (Resend → another, DB rate limit → Upstash Redis) by changing one file. Tests use the same interfaces with fakes.
- **API design.** API routes validate input, return consistent JSON shapes and correct HTTP status codes, never leak stack traces or internals, and are versionable (`/api/inquiry` can later sit beside `/api/v1/...` without breaking).
- **Idempotency.** The form sends a client-generated idempotency key; a double-click or retry never creates two rows or sends two emails.
- **Error handling.** React error boundaries (`error.tsx`, `global-error.tsx`) with on-brand fallbacks; every `await` on an external service has a timeout and a handled failure path; no unhandled promise rejections.
- **Structured logging.** A small `logger` that outputs JSON with a request ID, level and event name, never PII or secrets. Leave a documented hook for an error tracker (e.g. Sentry); ask me before adding one.
- **Database changes only through migrations** in `supabase/migrations/`, never by hand in the dashboard. Each migration is reversible or documented.
- **Feature flags** via typed config/env (e.g. `FEATURE_CASE_STUDIES`), so unfinished sections can ship hidden.

### Performance & scale (target: 10,000+ concurrent visitors without degradation)

- **The marketing pages are fully static** (prerendered at build time, served from Vercel's CDN). Verify in the build output that `/`, `/privacy`, `/terms` and `/404` are static, not server-rendered per request. Static pages served from a CDN handle 10,000 concurrent visitors without load on our servers.
- **Keep the browser light.** Server Components by default; `"use client"` only on components that need interactivity (header drawer, workflow, filter, form, counters, ticker controls). Lazy-load below-the-fold client components. No heavy animation libraries: CSS and small hooks only.
- **The form API scales independently.** Supabase is accessed through `supabase-js` (HTTP/PostgREST), not direct Postgres connections, so serverless functions don't exhaust database connections. The Supabase client is created once per function instance, not per request.
- **Rate limiting** works across many serverless instances (backed by the database or a shared store, never in-memory only). Document the upgrade path to Upstash Redis if traffic grows.
- **External calls in parallel** where independent (emails, webhook), each with a timeout, so one slow provider never blocks the response.
- **Caching headers** correct: long-lived immutable caching for hashed static assets, no caching for the API.
- **Load test (required in Phase 8):** use k6 or autocannon against a production build: (a) the home page at a level simulating 10,000 visitors over a short window, and (b) the `/api/inquiry` endpoint at a realistic peak (e.g. 50 requests/second for 1 minute, with rate limiting disabled for the test run only). Report p50/p95/p99 latency and error rate. Targets: 0% server errors, API p95 < 800 ms. Never run load tests against production or third-party services; mock email and Turnstile.

### Code quality gates

- Unit test coverage ≥ 90% for `lib/` and `server/`, ≥ 80% overall, enforced in CI.
- Every bug fix comes with a test that would have caught it.
- Dependency audit (`npm audit --omit=dev`) with no high or critical issues.
- No console errors or warnings in the browser on any page.
- Code is readable without the author: meaningful names, short functions, comments explain _why_ rather than _what_, and a `docs/ARCHITECTURE.md` explains the folder structure and how to add a new page, section, API route or service.

---

## 2B. Pre-launch audit: 20 required items

These are mandatory and are built into the phases below (the phase that delivers each item is in brackets). Where an item conflicts with the ARD, the note explains how to resolve it.

**Legal & security**

1. **Privacy policy** at `/privacy`, tailored to what the site actually collects (inquiry form fields, hashed IP, UTM data), cookies/local storage used, and the real processors (Vercel, Supabase, Resend, Cloudflare Turnstile, the booking tool, the analytics provider). Placeholder sections marked `PLACEHOLDER` for company details. Linked in the footer. [Phase 7]
2. **Terms & conditions** at `/terms`, matching an agency marketing site with an inquiry form. Linked in the footer. [Phase 7]
3. **Secrets off the frontend:** audit every client file, every `NEXT_PUBLIC_` variable and every committed config. Only genuinely public values (site URL, Turnstile site key, booking URL, analytics domain) may be public. Confirm `.env*` is git-ignored and run a secret scan (e.g. gitleaks) in CI. [Phase 1 setup, re-audited in Phase 8]
4. **Force HTTPS:** HSTS header (`max-age=63072000; includeSubDomains; preload`) and the other security headers from ARD §8.4 in `next.config` headers; document that Vercel redirects HTTP→HTTPS and that `www` → apex redirect is set in Vercel. [Phase 7]
5. **Cookie consent banner:** build an accessible consent banner (keyboard operable, focus-managed, equal-weight Accept/Reject buttons, choice stored and changeable via a "Cookie settings" footer link). Build a consent manager so **no non-essential script loads before consent**. ARD note: if I choose a cookieless analytics provider, ask me whether the banner should show by default or stay off behind a config flag. Either way, the mechanism must exist and be tested. [Phase 7]

**SEO & discovery** 6. **Unique `<title>` and meta description on every page** via the Next.js Metadata API, from typed config. [Phase 7] 7. **Social preview:** Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`, `og:site_name`) and Twitter Card tags on every page; a 1200×630 default OG image in brand style (generated with `opengraph-image.tsx`). [Phase 7] 8. **Favicon set:** `favicon.ico`, SVG icon, PNG sizes, `apple-touch-icon` (180×180), and web manifest, all from the TRISYS three-piece logo. [Phase 7] 9. **`sitemap.xml` and `robots.txt`** covering all public routes, blocking `/api/` and any future admin routes, and pointing to the sitemap. [Phase 7] 10. **Alt text audit:** every `<img>`/`next/image` has concise descriptive alt text; decorative images and SVGs use `alt=""` / `aria-hidden="true"`; meaningful SVGs have `role="img"` and an `aria-label`. [Phase 3, re-audited in Phase 8]

**Performance, accessibility & responsiveness** 11. **Images:** all raster images through `next/image` with AVIF/WebP, explicit `width`/`height` or `sizes`, lazy-loading below the fold and `priority` only on the LCP element. Report any image over 200 KB. [Phase 3, re-audited in Phase 8] 12. **Page speed:** audit bundle size (`@next/bundle-analyzer`), render-blocking resources, unused code and font loading; meet the Core Web Vitals and Lighthouse budgets in ARD §1.1. [Phase 8] 13. **Colour contrast:** check every text and interactive colour pair against WCAG AA (4.5:1 normal text, 3:1 large text and UI components), including hover, focus, disabled and placeholder states. Write a unit test that computes contrast ratios for the token pairs actually used, and fix failures by adjusting tokens (tell me which colours changed). [Phase 2, re-audited in Phase 8] 14. **Mobile friendly:** test at 320, 375, 390, 768, 1024 and 1440 px. No horizontal overflow, no clipped text, tap targets at least 44×44 px, readable font sizes, working mobile nav. Add a Playwright test that fails on horizontal scroll at any of these widths. [Phases 2–4, re-audited in Phase 8]

**UX, reliability & forms** 15. **Custom 404 page:** on brand, clear message, link back to home and to the contact section. [Phase 7] 16. **Broken links:** scan every internal link, anchor (`#pillars`, `#outcomes`, `#workflow`, `#impact`, `#contact`, `#book-call`), nav item, footer link and external URL. Fix dead anchors and wrong targets (e.g. "Read case study" links and "Privacy Policy" currently point to unrelated anchors in the design). Add an automated link checker to CI. [Phase 8] 17. **Form validation:** client- and server-side with the shared Zod schema, accessible inline errors, loading and success states (ARD §6.2). [Phases 5–6] 18. **Spam protection:** honeypot, rate limiting and Cloudflare Turnstile on every public form (ARD §5). [Phases 5–6]

**Analytics & conversion** 19. **Analytics:** wired through env variables (`NEXT_PUBLIC_ANALYTICS_PROVIDER`, `NEXT_PUBLIC_ANALYTICS_DOMAIN` or ID). If no value is set, analytics is simply off with no errors. It must respect the consent choice from item 5. Track key conversion events: "Book a call" clicks and successful inquiry submissions (no PII in events). Ask me which provider to use. [Phase 7] 20. **One clear primary CTA:** above the fold there is one dominant primary action ("Book a 30-minute call"), with "See how it works" visually secondary. All "Book a call" buttons across the page use the same label style and the same destination (`NEXT_PUBLIC_BOOKING_URL`). Review the visual hierarchy and report any section where it competes. [Phases 3 and 6, reviewed in Phase 8]

---

## 3. Phases

Each phase lists its tasks, the tests it must add, and its **exit gate**. Do not start the next phase until I reply "approved".

### Phase 0 — Recon & plan (no app code)

- Clone the repo, unzip/merge the provided files, read `docs/ARD.md` and `design/design_final.html` in full.
- Produce `docs/IMPLEMENTATION_PLAN.md` containing:
  - Component tree mapped to design sections (Header, Hero, HeroSystemDiagram, CapabilityTicker, SectionDivider, Pillars, Workflow, CaseStudies, Impact, CtaBand, InquiryForm, Footer).
  - Every interaction and animation in the design file, with how you'll implement it in React.
  - Every ARD §8.2 accessibility fix and where it applies.
  - A list of questions, conflicts or missing information.
- **Exit gate:** plan committed on `phase-0-plan`; questions sent to me. Wait.

### Phase 1 — Scaffold, tooling & CI

- Next.js + TypeScript strict, Tailwind with the full token set, fonts, ESLint, Prettier, Vitest, Playwright, axe, Lighthouse CI config.
- npm scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`, `test:integration`, `lhci`, `check` (runs all of them).
- GitHub Actions: on every PR run lint, typecheck, unit tests, build, Playwright e2e (Chromium, Firefox, WebKit) and axe.
- `.env.example` with every variable from ARD §10.
- Placeholder home page rendering one token-styled heading.
- **Tests:** a smoke unit test, a Playwright test that the home page loads with HTTP 200 and no console errors.
- **Exit gate:** `npm run check` passes locally; CI green on the PR.

### Phase 2 — Design system & layout shell

- Tokens verified one by one against the design file (write a small unit test asserting the key colour and font-size values from the Tailwind config).
- `Header` (sticky 72px, desktop nav with gold underline hover, mobile drawer), `Footer`, `SectionDivider` (all 6 colour variants from the design), scroll progress bar, logo SVG component.
- Mobile drawer: `aria-expanded`, `aria-controls`, closes on link click and on Esc, focus is managed correctly.
- **Tests:** component tests for the drawer; Playwright at 390px, 768px and 1440px widths; axe with zero violations.
- **Exit gate:** checks pass; screenshots at 3 widths attached to the PR.

### Phase 3 — Static sections (pixel-faithful port)

- Build every section from the design with the copy from `content/site.ts`: Hero (including the animated three-piece SVG, scan beam, flow lines, data packets, node pings), capability ticker, Pillars, Workflow, Case Studies, Impact, CTA band, Contact information column.
- Clipped-corner `trisys-cut-card` style and hover sheen preserved.
- Fix `hello@trisys-systems.com` → `hello@trisys.solutions` everywhere.
- Visual fidelity check: write a Playwright script that screenshots `design/design_final.html` (served locally) and the new page at 1440px and 390px, section by section. Put the image pairs in `test-results/fidelity/` and list any visible differences in the report.
- **Tests:** axe zero violations; one `h1`; heading order valid; all images/SVGs have correct `aria` handling; no layout shift from fonts.
- **Exit gate:** checks pass; fidelity screenshots reviewed and differences listed.

### Phase 4 — Interactions & motion

- Hero card pointer tilt, cycling telemetry text, scroll-reveal with stagger, count-up counters (fix the design's bug where `40–65%` counts as `40–0%…`), workflow auto-cycle with toggle + click selection + progress bar, case-study filter, ticker pause on hover.
- `prefers-reduced-motion`: every animation, cycle, tilt and count-up is off, and all content shows immediately.
- Content must be visible if JavaScript fails (only add the hidden reveal state after hydration).
- Workflow auto-cycle pauses on hover and focus.
- Case-study filter: buttons with `aria-pressed` (or full tab pattern; tell me which you chose and why).
- Timers and observers cleaned up on unmount (no leaks).
- **Tests:** unit tests for each hook (`useCountUp`, `useAutoCycle`, `useReveal`, `useReducedMotion`) using fake timers; Playwright tests for filter, workflow, drawer and reduced-motion emulation; axe.
- **Exit gate:** checks pass.

### Phase 5 — Backend: inquiry API & database

Follow ARD §5–§7 exactly.

- Local Supabase via the Supabase CLI; apply `0001_inquiries.sql`.
- `lib/schema.ts` (Zod, shared), `lib/supabase-admin.ts` (server-only, uses `import 'server-only'`), `lib/turnstile.ts`, `lib/email.ts` (Resend templates for the team notification and the prospect auto-reply, all user content escaped), `lib/rate-limit.ts` (3 per hashed IP per hour), `lib/ip-hash.ts` (SHA-256 with a salt).
- `app/api/inquiry/route.ts`: validate → honeypot → Turnstile → rate limit → insert → send emails (independent of the insert) → optional n8n webhook (fire-and-forget, short timeout) → response. Implement the ARD failure rules exactly, including the `[DB WRITE FAILED]` email subject.
- Capture UTM parameters, referrer, landing path, country (Vercel geo header), user agent.
- `app/api/cron/keepalive/route.ts` protected by `CRON_SECRET`, and `vercel.json` cron every 3 days (daily since Phase 7).
- **Tests (integration, against local Supabase, with Resend and n8n mocked at the HTTP layer and Cloudflare's official Turnstile test keys):**
  - valid submission → exactly 1 row, both emails attempted, 200
  - each invalid field → 400 with field errors, no row, no email
  - filled honeypot → rejected, no row, no email
  - missing or invalid Turnstile token → rejected
  - 4th submission from one IP within an hour → 429
  - Supabase unreachable → team email still sent with the flagged subject, user gets 200
  - Supabase and email both failing → 500 with a safe message
  - n8n failing or timing out → response unaffected
  - **RLS:** the anon key cannot select or insert on `inquiries`
  - keep-alive route rejects requests without `CRON_SECRET`
  - no secret or raw IP appears in any log output
- **Exit gate:** `npm run test:integration` passes; CI runs integration tests with the Supabase CLI service; checks pass.

### Phase 6 — Inquiry form UI & integration

- `InquiryForm` as in the design, plus the ARD §6.2 additions: consent checkbox, honeypot, Turnstile widget, inline field errors with `aria-describedby`, focus moves to the first invalid field, `aria-live` status region, loading/disabled submit, success state with a "Book a call" link (`NEXT_PUBLIC_BOOKING_URL`), mailto fallback on server error.
- All "Book a call" buttons use `NEXT_PUBLIC_BOOKING_URL`.
- **Tests:** component tests for every validation state; Playwright full-flow e2e against local Supabase (submit → row exists → mocked emails captured); keyboard-only completion of the form; axe on all form states.
- **Exit gate:** checks pass.

### Phase 7 — SEO, legal, security, analytics

- Metadata, canonical, Open Graph and Twitter image (`opengraph-image.tsx` in brand style), `sitemap.ts`, `robots.ts`, favicon set from the logo, `Organization` + `ProfessionalService` JSON-LD.
- `/privacy` and `/terms` pages, with clearly marked `PLACEHOLDER` sections for me to complete (do not write legal text that claims facts you don't know, such as the company registration).
- Branded `not-found.tsx`.
- Security headers from ARD §8.4, including a CSP that allows only Turnstile, the booking tool and the analytics provider. Verify that the page and form still work with the CSP enabled.
- Cookieless analytics (Plausible or Vercel Web Analytics; ask me which).
- _Added after Phase 5:_ the keep-alive job deletes `spam` rows older than 30 days, and a safeguard catches inquiries whose team email failed (see "Phase 5 decisions" in the decisions log).
- **Tests:** e2e checks for meta tags, JSON-LD validity, sitemap and robots responses, security headers present, 404 page; no CSP violations in the console.
- **Exit gate:** checks pass.

### Phase 8 — QA, performance & launch readiness

- Lighthouse CI on a production build with budgets from ARD §1.1 (mobile Performance ≥ 95, Accessibility 100, SEO 100, Best Practices 100); JS first-load budget < 90 KB gzipped.
- Cross-browser e2e (Chromium, Firefox, WebKit) and mobile viewports.
- `npm run launch-check` script that **fails** if any `PLACEHOLDER` marker remains, if `trisys-systems.com` appears anywhere, or if any required env var is missing.
- `docs/DEPLOYMENT.md`: step-by-step for me (Supabase prod project and migration, Resend domain verification with SPF/DKIM/DMARC, Turnstile keys, Vercel env vars, cron, domain + `www` redirect, smoke test after deploy).
- Load test as specified in section 2A, with results in `docs/LOAD_TEST.md`.
- Full re-audit of all 20 items in section 2B.
- `docs/ARCHITECTURE.md` as specified in section 2A.
- Walk through every item in ARD §12 and mark each pass/fail with evidence.
- **Final checklist:** a table of all 20 items from section 2B with status **Done / Needs manual input / Flagged for review**, evidence (test name or file path), and exactly what I must supply before launch (keys, images, legal details, content).
- **Exit gate:** all checks pass except `launch-check` (which is expected to fail until I replace the placeholder content). Final report and checklist sent.

---

## 4. Phase report format

At the end of every phase, reply with exactly these sections:

1. **Done** — what was built, with file paths.
2. **Tests** — the command output summary for `lint`, `typecheck`, `test`, `test:integration` (where relevant), `test:e2e`, `build`; number of tests added; CI link and status.
3. **Deviations** — anything that differs from the ARD or design, and why.
4. **Suppressions** — every `any`, `@ts-ignore`, `eslint-disable` or skipped test, with justification (should be empty).
5. **Needs from me** — keys, accounts, content or decisions, with exact env var names.
6. **Audit items covered** — which of the 20 items in section 2B this phase delivered, with evidence.
7. **Risks / known issues.**
8. **PR link.**

Then stop and wait.

---

## 5. Start now

Begin **Phase 0** only. Confirm you can access the repo and the zip contents, read both source files in full, write `docs/IMPLEMENTATION_PLAN.md`, and send me your questions.
