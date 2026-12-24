# TRISYS Website: Implementation Plan

|                          |                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Status**               | Phase 0 approved 19 Dec 2026. Owner decisions in §9 override the questions in §7                                                                         |
| **Date**                 | 19 Dec 2026                                                                                                                                              |
| **Sources read in full** | `docs/ARD.md` (366 lines), `design/design_final.html` (1,285 lines), `supabase/migrations/0001_inquiries.sql` (48 lines), `CLAUDE_CODE_MASTER_PROMPT.md` |
| **Precedence**           | Owner's chat messages → ARD → design → engineering judgment (asked first if it affects behaviour, data, security, cost or visible content)               |

---

## 1. Repository state at Phase 0

- Local repo `trisys-website/` has one commit on `main`: `4cdd728 Initial commit: design source, ARD, Supabase inquiries migration`. It contains `.gitignore`, `README.md`, `design/design_final.html`, `docs/ARD.md` and `supabase/migrations/0001_inquiries.sql`.
- GitHub `MuhammadFahad-offcl/Trisys-website` exists and is **empty**, so the local commit becomes the starting state with no merge needed.
- **GitHub reports the repo as public, while the brief says private.** Nothing has been pushed yet (see Q1).
- Local tooling: Node 26.13.0, npm 11.20.0, Docker 29.9.3 (needed for the Supabase CLI local stack), gh 2.103.3 authenticated with the `repo` and `workflow` scopes.

---

## 2. Target folder structure

Extends ARD §10 with the layers from master prompt §2A.

```
app/
  layout.tsx                 fonts, metadata defaults, skip link, ScrollProgress, Header, Footer
  page.tsx                   static landing page (sections only, no logic)
  privacy/page.tsx           terms/page.tsx
  not-found.tsx  error.tsx  global-error.tsx
  sitemap.ts  robots.ts  opengraph-image.tsx  icon.svg  apple-icon.png  manifest.ts
  api/inquiry/route.ts       api/cron/keepalive/route.ts
components/
  ui/                        Button, Logo, Icon set, CutCard, Eyebrow, Container, VisuallyHidden
  layout/                    Header, MobileNav, Footer, ScrollProgress, SectionDivider
  sections/                  Hero, HeroSystemDiagram, HeroTelemetry, CapabilityTicker, Pillars,
                             Workflow, CaseStudies, Impact, StatCounter, CtaBand, Contact, InquiryForm
  consent/                   ConsentBanner, ConsentProvider
hooks/                       useReducedMotion, useReveal, useCountUp, useAutoCycle, usePointerTilt,
                             useScrollProgress, useHydrated
content/site.ts              all copy, typed; PLACEHOLDER flags (ARD §9)
config/site.ts               nav, links, feature flags, SEO defaults
lib/                         schema.ts (shared Zod), env.ts (public schema), cn.ts, analytics.ts, contrast.ts
server/                      all files import 'server-only'
  env.ts                     server env schema
  supabase-admin.ts  turnstile.ts  email/ (service + templates)  rate-limit.ts
  ip-hash.ts  logger.ts  webhook.ts  inquiry-service.ts (orchestration)
types/                       api.ts (request/response unions), inquiry.ts
supabase/migrations/         0001 (given), 0002 (idempotency, pending Q14)
tests/ unit/ integration/ e2e/
docs/                        ARD.md, IMPLEMENTATION_PLAN.md, ARCHITECTURE.md, DEPLOYMENT.md, LOAD_TEST.md
```

ARD §10 names `lib/supabase-admin.ts`, `lib/email.ts` and `lib/turnstile.ts`. I propose putting server-only modules in `server/` so the client/server boundary is visible in the folder name; every one of them also imports `server-only`. If you'd rather keep the ARD's exact paths, I'll do that (Q22).

---

## 3. Component tree mapped to the design

`RSC` = Server Component (static HTML, no JS shipped). `Client` = `"use client"` island.

| Component                   | Design lines                                                  | Kind                        | Notes                                                                                                                                                                                                                       |
| --------------------------- | ------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ScrollProgress`            | 242–245, 1056–1066                                            | Client                      | Gradient bar navy→gold→forest. Animate with `transform: scaleX()` rather than `width` (ARD §8.1: transform/opacity only).                                                                                                   |
| `Header`                    | 249–289                                                       | RSC shell                   | Sticky, 72 px, `bg-canvas/95`, backdrop blur, bottom border, adds `shadow-sm` after 8 px of scroll (handled by a tiny client piece).                                                                                        |
| ↳ `Logo`                    | 253–261, 992–1000                                             | RSC                         | Three-piece SVG; colour and mono-white variants. Wordmark "TRISYS" with sub-line "SYSTEMS & INNOVATION".                                                                                                                    |
| ↳ `DesktopNav`              | 264–269                                                       | RSC                         | 4 anchor links with a gold 2 px underline that grows on hover; also on `:focus-visible`. Links come from `config/site.ts`.                                                                                                  |
| ↳ `BookCallButton`          | 272, 287                                                      | RSC                         | Shared primary CTA; `href` = `NEXT_PUBLIC_BOOKING_URL`.                                                                                                                                                                     |
| ↳ `MobileNav`               | 276–288, 1097–1117                                            | Client                      | Toggle button with `aria-expanded` and `aria-controls`; closes on link click, Esc and outside click; focus goes to the first link on open and back to the toggle on Esc. Icon swaps menu ↔ close.                           |
| `Hero`                      | 292–414                                                       | RSC                         | Badge (`role="status"` removed per ARD §8.2), H1, body text, 2 CTAs, 3 stat tiles.                                                                                                                                          |
| ↳ `HeroSystemDiagram`       | 339–410                                                       | RSC + small Client wrapper  | Card with scan beam, header row, SVG (grid lines, 3 flow lines, 3 data packets, 3 assembling pieces, 3 node pings, 3 labels), footer row. A client wrapper adds the pointer tilt.                                           |
| ↳ `HeroTelemetry`           | 349, 1082–1095                                                | Client                      | Cycles 3 strings every 2.8 s; static under reduced motion. Wording pending Q6.                                                                                                                                              |
| `CapabilityTicker`          | 416–438                                                       | RSC (pure CSS)              | Duplicate row is `aria-hidden`. The design puts `aria-label` on a plain `div`, which axe reports as invalid; I'll use a `<section aria-label>` with a `<ul>`. Pause control: Q10.                                           |
| `SectionDivider`            | 440–447, 559–566, 652–659, 759–766, 818–825, 849–856, 976–983 | RSC                         | 7 instances, 6 distinct `(from, to, accent)` combinations: navy→white/gold, white→navy/gold, navy→mist/forest, mist→white/gold, white→forest/gold, forest→mist/gold, mist→navy/gold. Typed props `from`, `to` and `accent`. |
| `Pillars` (`#pillars`)      | 449–557                                                       | RSC                         | Section header + 3 `PillarCard`s (`CutCard`, top border colour per pillar, icon, 3 bullets, footer label and number).                                                                                                       |
| `Workflow` (`#workflow`)    | 568–650                                                       | Client                      | Header, auto-cycle toggle, progress rail (lg+), 3 `WorkflowStep` buttons.                                                                                                                                                   |
| `CaseStudies` (`#outcomes`) | 661–757                                                       | Client (filter) + RSC cards | Filter buttons, 3 `CaseStudyCard`s. Content pending Q3.                                                                                                                                                                     |
| `Impact` (`#impact`)        | 768–816                                                       | RSC + `StatCounter` Client  | 3 stat cards with count-up.                                                                                                                                                                                                 |
| `CtaBand` (`#book-call`)    | 827–847                                                       | RSC                         | Forest band, eyebrow, H2, primary CTA.                                                                                                                                                                                      |
| `Contact` (`#contact`)      | 858–974                                                       | RSC                         | Left column: eyebrow, H2, intro, response-time card, email, coverage.                                                                                                                                                       |
| ↳ `InquiryForm`             | 903–969                                                       | Client, lazy                | Phase 6. Lazy-loaded below the fold; Turnstile script is loaded only when the form nears the viewport.                                                                                                                      |
| `Footer`                    | 986–1048                                                      | RSC                         | Logo (white), blurb, 3 link columns (headings changed from `h3` to `h2` styled identically, ARD §8.3), © line, Privacy / Terms / Cookie settings links.                                                                     |
| `ConsentBanner`             | — (new)                                                       | Client                      | Phase 7; display depends on Q9.                                                                                                                                                                                             |

**Icons.** The design uses Material Symbols `menu`, `hub`, `psychology`, `verified`, `arrow_forward`, `schedule`, `mail`, `public` and `check_box`. I'll use `lucide-react` (tree-shaken, each icon imported individually): `Menu` (+ `X` for the open drawer), `Network`, `BrainCog`, `BadgeCheck`, `ArrowRight`, `Clock`, `Mail`, `Globe`, `SquareCheck`. Shapes differ slightly from Material Symbols. This is called out in the fidelity report.

---

## 4. Interactions and animations

Global rule: every animation is CSS or a small hook, uses `transform`/`opacity` only, stops under `prefers-reduced-motion`, and cleans up its timers and observers on unmount. No animation library.

| #   | Interaction (design lines)                                                         | Implementation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Scroll progress bar (1056–1062)                                                    | `useScrollProgress`: passive scroll listener, `requestAnimationFrame`-throttled, sets `transform: scaleX(p)` with `transform-origin: left`.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2   | Header shadow after 8 px (1063–1065)                                               | Same hook; toggles a `data-scrolled` attribute and CSS adds the shadow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 3   | Logo hover scale 1.05 (253)                                                        | CSS `group-hover:scale-105`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 4   | Nav gold underline (265–268)                                                       | CSS `after:` pseudo-element, also on `focus-visible`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 5   | CTA hover lift + tint (272, 314, 318…)                                             | CSS `hover:-translate-y-0.5`, `hover:bg-warm-gold-tint`. Lift disabled under reduced motion.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 6   | Mobile drawer (1097–1117)                                                          | `MobileNav` state + Esc key listener + focus management; `hidden` attribute kept so it is removed from the tab order when closed.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 7   | Hero badge pulse (300)                                                             | CSS `statusPulse` keyframes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 8   | Hero card pointer tilt ±3° (1068–1080)                                             | `usePointerTilt`: `mousemove` → rAF → `transform: perspective(900px) rotateX/Y`; off under reduced motion, on touch-only devices (`pointer: coarse`), and while the card is off-screen (ARD §8.1).                                                                                                                                                                                                                                                                                                                                                                    |
| 9   | Scan beam sweep (343)                                                              | CSS `scanSweep` 4.2 s.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 10  | Telemetry text cycle every 2.8 s (1082–1095)                                       | `useAutoCycle(3, 2800)`; text in a non-live element (decorative, not announced).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 11  | Flow-line dash march (360–362)                                                     | CSS `flowDash` on `stroke-dashoffset`. This is a paint property rather than transform/opacity, but it's tiny and is the only way to keep the look. Flagged as a minor ARD §8.1 deviation.                                                                                                                                                                                                                                                                                                                                                                             |
| 12  | Data packets along paths (365–373)                                                 | **The design uses SMIL `<animateMotion>`, which CSS `prefers-reduced-motion` cannot stop (a bug in the design).** I'll replace it with CSS `offset-path` + `offset-distance` keyframes, which a media query can switch off. Same paths and durations (2.2 s, 2.5 s, 2.1 s).                                                                                                                                                                                                                                                                                           |
| 13  | Three-piece assemble on load (176–190)                                             | CSS keyframes, same delays (80/210/340 ms). Shown immediately under reduced motion.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 14  | Node pings (194–198)                                                               | CSS `nodePing`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 15  | Ticker marquee, 24 s, hover-pause (199–206)                                        | CSS; also pauses on `:focus-within`. Pause control per Q10.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 16  | Card hover sheen (109–130)                                                         | CSS `::after` sweep on `.trisys-cut-card`, as in the design.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 17  | Card hover lift −6 px (466, 684)                                                   | CSS, disabled under reduced motion.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 18  | Scroll reveal with 70 ms stagger (1119–1135)                                       | `useReveal` + a `<Reveal>` wrapper. **The hidden state is applied only after hydration** (`html.js-reveal` class set by an inline script, removed if hydration fails), so content is visible without JS (ARD §8.2). Stagger by index within a group.                                                                                                                                                                                                                                                                                                                  |
| 19  | Count-up counters (1137–1174)                                                      | `useCountUp`: rAF, 900 ms, ease-out cubic, starts on 25 % visibility, runs once. **Bug fix:** the design counts only the upper bound behind a fixed prefix, so `40–65%` renders `40–0%…` and `3–6 wks` renders `3–0 wks`. I'll model each value as `{ from?, to, prefix, suffix }` and animate both ends of a range together (proposal in Q11). Server-rendered HTML always holds the final value, so no-JS and reduced-motion users see the real figure, and screen readers get the final value through a visually hidden copy with the animated span `aria-hidden`. |
| 20  | Workflow auto-cycle every 3.2 s + toggle + click select + progress bar (1176–1231) | `useAutoCycle`: pauses on hover and on focus-within (WCAG 2.2.2), stops when the section is off-screen, off by default under reduced motion. The toggle uses `aria-pressed`. Clicking a step stops the cycle (as in the design). The active step gets `aria-current="step"`. Progress rail uses `scaleX` (1/3, 2/3, 1).                                                                                                                                                                                                                                               |
| 21  | Case-study filter (1233–1260)                                                      | See §5 (buttons with `aria-pressed`). Hidden cards use the `hidden` attribute; a polite live region announces "Showing N case studies".                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 22  | Form validation (1262–1282)                                                        | Replaced in Phase 6 by the full ARD §6.2 behaviour.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

---

## 5. ARD §8.2 accessibility fixes: where each applies

| Fix                                                                         | Where                  | How                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Remove `role="status"` from the static hero badge                           | `Hero` (design l. 299) | Plain `<p>`.                                                                                                                                                                                                                                                                                                                                        |
| Case-study filter semantics                                                 | `CaseStudies` (l. 675) | **Chosen: drop `role="tablist"` and use buttons with `aria-pressed`.** Reason: a filter narrows one list and doesn't switch between panels, so the tab pattern (with its arrow-key model and one `tabpanel` per tab) describes the wrong thing to screen-reader users. Wrapped in `role="group"` with `aria-label="Filter case studies by pillar"`. |
| Workflow auto-cycle pauses on hover/focus, off under reduced motion         | `Workflow`             | `useAutoCycle` (item 20 above).                                                                                                                                                                                                                                                                                                                     |
| Reveal content visible without JS                                           | `Reveal`               | Hidden state only after hydration (item 18 above).                                                                                                                                                                                                                                                                                                  |
| `aria-required`, `aria-describedby` errors, `aria-live` result              | `InquiryForm`          | Phase 6.                                                                                                                                                                                                                                                                                                                                            |
| Ticker duplicate `aria-hidden`; stop under reduced motion                   | `CapabilityTicker`     | Kept; also fixes the invalid `aria-label` on a `div`.                                                                                                                                                                                                                                                                                               |
| Visible focus ring on every interactive element, including case-study links | Global                 | A `focus-visible` outline utility on all links, buttons and inputs, with ring colour chosen per background (navy on light, gold on navy, white on forest), all ≥ 3:1. The design's case-study links, filter buttons, mobile toggle, footer links and inputs currently have none.                                                                    |

**Further a11y issues found in the design (beyond §8.2):**

- Footer column titles are `h3` with no `h2` above them → `h2` with the same styling (also ARD §8.3).
- No skip link → add "Skip to content" (visually hidden until focused).
- Anchor targets slide under the 72 px sticky header → `scroll-margin-top: 80px` on sections.
- Mobile toggle is 40×40 px → 44×44 px (master prompt item 14).
- Form inputs have `focus:outline-none` with only a border colour change → replace with a visible focus ring.
- SMIL packets ignore reduced motion → item 12 above.
- **Contrast (computed, WCAG AA):** every text pair in the design passes (lowest is gold on `deep-navy-hover` at 4.99:1). Two failures: **input borders** `outline-subtle` on mist/canvas at 1.19–1.29:1 (needs 3:1 for form control boundaries) and **placeholder text** (`on-surface-muted` at 60 % on mist) at 3.08:1 (needs 4.5:1). Fix options are in Q12.

---

## 6. Backend plan summary (Phases 5–6)

Follows ARD §5–§7 exactly. Route order: parse JSON → Zod → honeypot → Turnstile → rate limit → idempotency check → insert → (team email ‖ auto-reply) in parallel → n8n fire-and-forget (2 s timeout) → response.

- Every external call has a timeout (Turnstile 5 s, Supabase 5 s, Resend 8 s, n8n 2 s).
- Rate limit: count rows where `ip_hash = $1 and created_at > now() - interval '1 hour'`, using the existing `inquiries_ip_recent_idx` index. It works across serverless instances because the count lives in Postgres. Upgrade path to Upstash Redis documented behind a `RateLimiter` interface.
- Service interfaces: `EmailService`, `SpamGuard` (Turnstile), `RateLimiter`, `InquiryStore`, `WebhookNotifier`, `Analytics`. Fakes for tests.
- Logger: JSON lines `{ level, event, requestId, ... }`; never name, email, IP or keys. A test asserts this.
- Keep-alive: `GET /api/cron/keepalive` with `Authorization: Bearer ${CRON_SECRET}`, runs `select id from inquiries limit 1`; `vercel.json` cron `0 6 */3 * *`. (Phase 7: daily, `0 6 * * *`, with the spam clean-up and the check for waiting inquiries.)
- Supabase client: created once per function instance through `supabase-js` (HTTP), no direct Postgres connections.

---

## 7. Conflicts, gaps and questions

Each has a recommendation. **I need answers before Phase 1** on Q1 and Q2. The rest can come any time before the phase noted.

### Blocking

**Q1. Repo visibility.** GitHub reports `MuhammadFahad-offcl/Trisys-website` as **public**; the brief says private. The ARD includes internal pricing, owner names and backend design. I have not pushed anything. _Recommendation:_ make it private (Settings → General → Danger Zone → Change visibility), then tell me and I'll push `main` and `phase-0-plan`. Note: private repos on a free plan can't use branch protection, which ARD §8.4 asks for. That requires GitHub Pro/Team, or accepting no enforced protection.

**Q2. Tailwind major version.** Current stable is v4 (CSS `@theme` config). _Recommendation:_ v4, with every token ported to `@theme`. Font-size tokens carry line-height, letter-spacing and weight through v4's `--text-*--line-height` etc. variables. I'll confirm the exact latest stable versions of Next.js, React and Tailwind from their official docs at the start of Phase 1.

### Content (ARD §9, needed by Phase 3)

**Q3. Case studies** ("42 hrs/wk saved", "68% faster triage", "$180k/yr saved", "14 warehouses"). Options: (a) port as-is, flagged `PLACEHOLDER` and labelled "Example engagement" on the card; (b) hide the whole section behind `FEATURE_CASE_STUDIES=false` until real ones exist; (c) you supply real projects now. _Recommendation:_ (a) for the build so the design is verified, with the flag defaulting to **off** in production so it can't ship by accident.

**Q4. "Read case study" links.** The design points them at `#book-call`; there are no case-study pages. Options: (a) remove the link and keep the build-time label; (b) link to booking with honest text ("Discuss a similar project"); (c) hide until v2 pages exist. _Recommendation:_ (c), driven by an optional `href` per case study: no `href`, no link.

**Q5. Hero stat "30–65% Manual ops hours reclaimed"** (ARD: rephrase as a target or back with data). It also conflicts with the Impact section's "40–65%". I won't write new claims, so please supply the wording, or approve a minimal change such as prefixing the label with "Typical target:". Same question for the Impact cards (currently tagged "[Placeholder — verify with client stats]"): keep those visible tags while `PLACEHOLDER`, or hide the section?

**Q6. Telemetry "Pipeline Active · 99.98% / RAG Index Synced · 18ms / Agents Running · 0 Errors".** ARD: label the card "Illustrative" or reword to non-numeric states. _Recommendation:_ keep the three strings but add a small "Illustrative" label in the card footer (replacing nothing else). Or give me non-numeric wording.

**Q7. Promises to keep or drop:** "A senior systems architect—never a junior sales rep—will review your note", "NDA available prior to technical discovery", "Audited security & role permissions", "A senior TRISYS architect will reply within 1 business day", plus the footer link "Security & NDA" (no page exists). Which stay? _Recommendation:_ keep them in `content/site.ts` flagged `PLACEHOLDER`; remove the "Security & NDA" footer link and put "Terms" in its place, unless you want a page for it.

**Q8. About / team section** (ARD §9 says add "Who we are" with three founders; it isn't in the design). _Recommendation:_ build nothing now. If you want it in v1, send names, roles, photos and a short paragraph and I'll design it in the same visual language, as a separate approved addition.

### Behaviour and providers

**Q9. Analytics and consent banner.** The master prompt asks you to pick Plausible or Vercel Web Analytics, and says the consent banner mechanism must exist; ARD §8.5 says a cookieless tool needs no banner. _Recommendation:_ Plausible (EU-hosted, script loads only from `plausible.io`, simple custom events), with the consent manager built and tested but the banner **off by default** behind `NEXT_PUBLIC_CONSENT_BANNER=false`. Needed by Phase 7.

**Q10. Ticker pause control.** WCAG 2.2.2 wants a pause mechanism for auto-moving content; hover-pause doesn't help keyboard or touch users, and ARD §8.2 accepts reduced-motion stopping. _Recommendation:_ add a small pause/play button at the right end of the ticker (12 px icon in gold, 44 px tap area). This is a small visible addition. Alternative: rely on reduced motion plus hover/focus pause only.

**Q11. Counter range animation.** _Recommendation:_ both ends count up from 0 together (`0–0%` → `40–65%`, `0–0 wks` → `3–6 wks`). Alternative: the lower bound stays fixed and the upper bound counts up from the lower bound (`40–40%` → `40–65%`).

**Q12. Contrast fixes (changes visible colours).** (a) Input borders: the existing `outline` token (#C4C6CE) is still too light at 1.57:1 on mist, so I'd add an input-border token **#767A85** (3.96:1 on mist, 4.29:1 on canvas) used only for form controls; (b) placeholder: use full `on-surface-muted` (#44474D, 8.6:1) instead of 60 % opacity, or **#6B6E76** (4.71:1 on mist) for a lighter look. _Recommendation:_ (a) new token `input-border: #767A85`, (b) #6B6E76. No existing brand token changes.

**Q13. "See how it works" target.** The design links it to `#outcomes` (case studies). The label suggests `#workflow`. And if case studies are hidden (Q3b), `#outcomes` would be a dead anchor. _Recommendation:_ `#workflow`.

**Q14. Idempotency storage needs a new migration.** The master prompt requires an idempotency key; the schema has no column for it. _Recommendation:_ `0002_inquiry_idempotency.sql` adding `idempotency_key uuid unique` (nullable). A retry with the same key returns the original 200 without a new row or new emails. Down-migration documented. Needed by Phase 5.

**Q15. Honeypot response.** _Recommendation:_ return a normal-looking `200 { ok: true }` with no row and no email, so bots don't learn the trap. The alternative is a `400`. Either satisfies "rejected, no row, no email".

**Q16. Rate limit when Supabase is down.** The limiter needs the DB. _Recommendation:_ fail **open** (allow the submission, log `rate_limit_unavailable`) so the lead still reaches the team by email. Turnstile and the honeypot still apply. Failing closed would lose real leads whenever the project is paused.

**Q17. "Book a call" destination.** Master prompt: all of them go to `NEXT_PUBLIC_BOOKING_URL`. In the design, the header, hero and mobile buttons go to `#book-call` and the CTA band button goes to `#contact`. _Recommendation:_ every "Book a call" button → booking URL, opening in a new tab with `rel="noopener"`. If the env var is empty (local/preview), fall back to `#contact` so nothing is dead. Which booking tool and whose calendar (ARD §13 Q2)?

**Q18. No-JS form fallback.** Turnstile needs JavaScript, so a plain POST without JS can't pass verification. _Recommendation:_ show the `mailto:hello@trisys.solutions` fallback in a `<noscript>` block above the form (ARD's "at minimum" option).

**Q19. Supabase Studio link in team email.** Building it needs the project ref. _Recommendation:_ a new optional server env var `SUPABASE_STUDIO_URL` (e.g. `https://supabase.com/dashboard/project/<ref>/editor`); the link is left out if empty.

### Decisions only you can make (needed before launch, not blocking)

**Q20.** Notification recipient: shared inbox or round-robin? (`INQUIRY_NOTIFY_TO`)
**Q21.** Budget ranges confirmed, or hide prices? Supabase region (EU or US)? Arabic version timing? (ARD §13 Q3, Q4, Q6.) Budget options will be `PLACEHOLDER`-flagged until confirmed.
**Q22.** Server-only modules in `server/` (my proposal) or the ARD's `lib/` paths?

---

## 8. Phase roadmap

| Phase | Branch              | Key outputs                                                                                               |
| ----- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| 0     | `phase-0-plan`      | This document                                                                                             |
| 1     | `phase-1-scaffold`  | Next.js + TS strict, Tailwind tokens, fonts, lint/format/test tooling, CI, `.env.example`, env validation |
| 2     | `phase-2-shell`     | Header, MobileNav, Footer, SectionDivider, ScrollProgress, Logo, contrast unit test                       |
| 3     | `phase-3-sections`  | All static sections, `content/site.ts`, fidelity screenshots                                              |
| 4     | `phase-4-motion`    | Hooks, interactions, reduced motion                                                                       |
| 5     | `phase-5-api`       | Inquiry API, migrations, services, integration tests                                                      |
| 6     | `phase-6-form`      | InquiryForm, Turnstile widget, full-flow e2e                                                              |
| 7     | `phase-7-seo-legal` | Metadata, OG, legal pages, 404, headers/CSP, analytics, consent                                           |
| 8     | `phase-8-launch`    | Lighthouse, load test, launch-check, docs, final audit                                                    |

Each phase ends with `npm run check` passing, CI green, a PR into `main` and the report in master prompt §4.

---

## 9. Owner decisions (19 Dec 2026)

| Q          | Decision                                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1         | Repo stays **public**. Branch protection on `main`: PR + passing CI required. gitleaks secret scan in CI is **mandatory and blocking**.                                                              |
| Q2         | Tailwind v4 (`@theme`).                                                                                                                                                                              |
| Q3         | Case studies kept, flagged `PLACEHOLDER`, hidden in production by `FEATURE_CASE_STUDIES=false`.                                                                                                      |
| Q4         | "Read case study" links hidden until case-study pages exist.                                                                                                                                         |
| Q5         | Hero stat becomes "Typical target: 30–65%"; the Impact card uses the same 30–65% range. Both `PLACEHOLDER`.                                                                                          |
| Q6         | Telemetry keeps its strings, plus a small "Illustrative" label.                                                                                                                                      |
| Q7         | Keep "NDA available prior to technical discovery". Remove "Audited security" wording (not in the ARD). Footer "Security & NDA" link replaced by "Terms". Other promises stay, flagged `PLACEHOLDER`. |
| Q8         | No team content now; build a `Team` section component behind `FEATURE_TEAM=false`.                                                                                                                   |
| Q9         | Plausible. Consent banner built and tested, off by default via a config flag.                                                                                                                        |
| Q10        | Ticker gets a pause/play button.                                                                                                                                                                     |
| Q11        | Both ends of a range count up from 0.                                                                                                                                                                |
| Q12        | New named tokens: `input-border` #767A85, `placeholder` #6B6E76.                                                                                                                                     |
| Q13        | "See how it works" → `#workflow`.                                                                                                                                                                    |
| Q14        | Idempotency via `0002_*.sql`.                                                                                                                                                                        |
| Q15        | Honeypot → silent `200 { ok: true }`, no row, no email.                                                                                                                                              |
| Q16        | Rate limit fails open when the DB is down, logged at `warn`; Turnstile still applies.                                                                                                                |
| Q17        | Cal.com. Every "Book a call" → `NEXT_PUBLIC_BOOKING_URL`, fallback `#contact` when empty. Owner supplies the URL.                                                                                    |
| Q18        | No-JS: `mailto:` fallback in `<noscript>`.                                                                                                                                                           |
| Q19        | Optional `SUPABASE_STUDIO_URL`.                                                                                                                                                                      |
| Q20        | Notifications to `hello@trisys.solutions`.                                                                                                                                                           |
| Q21        | Budget ranges unchanged, `PLACEHOLDER`. Supabase region `eu-central-1` (Frankfurt). Arabic in v2; all copy stays in `content/site.ts` for translation.                                               |
| Q22        | Server-only code in `server/`.                                                                                                                                                                       |
| Extra a11y | Focus outlines, skip link, `scroll-margin-top`, 44 px menu button, ticker ARIA fix, CSS-driven packets: all approved.                                                                                |

---

## 10. Copy for trades and B2B services (24 Dec 2026)

The owner asked for the copy and mobile layout of a reworked design file. The brand, routes, headers, feature
flags and form backend stay as they were. These points change earlier decisions:

| Before                                        | Now                                                                                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Q4: "Read case study" links hidden            | Example cards link to the inquiry form ("Get this for my business"). Each is labelled "Example".                                    |
| Q5: 30–65% in the hero and the Impact section | Impact shows 40–65%, 60 sec and 3–6 wks. The hero shows 60 sec, 24/7 and 3–6 wks. All are targets or typical values, `PLACEHOLDER`. |
| Q6: "Illustrative" label on the hero card     | The card is titled "Example day".                                                                                                   |
| Q17: "Book a call" opens Cal.com              | It leads to the inquiry form. Cal.com is offered after an inquiry is sent and in the auto-reply.                                    |
| Q21 and migration 0003: budget ranges         | Under $1,500, $1,500–$5,000, $5,000–$15,000, $15,000+, Not sure yet. Migration 0004 also keeps every older value valid.             |
| No phone number                               | Optional `TRISYS_PHONE`, for WhatsApp and tap-to-call.                                                                              |
