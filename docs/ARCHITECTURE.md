# Architecture

## Folders

| Folder                           | What belongs there                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| `app/`                           | Routes only: pages, API routes, error pages, icons. As little code as possible          |
| `components/`                    | `sections/` of the home page, `layout/`, `inquiry/`, `consent/`, `legal/`, shared `ui/` |
| `hooks/`                         | Browser behaviour, one hook per file                                                    |
| `content/`                       | All visible copy. Text that is not final is wrapped in `PLACEHOLDER()`                  |
| `config/`                        | Routes, links, feature flags, page metadata                                             |
| `lib/`                           | Code without React that the browser or both sides use                                   |
| `server/`                        | Server only: database, email, spam check. Every file imports `server-only`              |
| `supabase/migrations/`, `types/` | The database, and types shared between parts                                            |
| `scripts/`                       | Checks and tools. Nothing here is part of the site                                      |
| `tests/`                         | `unit/`, `integration/`, `e2e/`, `e2e-flags/` (optional features on), `e2e-inquiry/`    |

## How to add something

- **A page:** see [Page metadata](#page-metadata).
- **A section of the home page:** copy in `content/site.ts`, a Server Component in
  `components/sections/`, its id in `anchors` (`config/site.ts`), then place it in `app/page.tsx`. Register
  new colour pairs in `lib/design/contrast-pairs.ts`, and add the id to the order test in
  `tests/e2e/sections.spec.ts`. Interactive parts become a small client component that gets its copy as
  props.
- **An API route:** `app/api/<name>/route.ts` handles HTTP only. Limit the body with `readJson()`,
  validate with Zod, log with `createLogger()`, send `Cache-Control: no-store`, and never return an
  error's own message. The work itself goes into `server/`. Add tests in `tests/integration/`.
- **An external service:** define an interface for what we need, implement it in `server/` with a
  timeout, throw `ServiceError` with a short code, and choose the implementation in
  `server/inquiry-deps.ts`. New variables go into `lib/env-schema.ts` and `.env.example`; a new processor
  of personal data goes into the Privacy Policy.

## Rendering

- **Why `cacheComponents` and `partialPrefetching` are on:** both are stable top-level options in
  Next.js 16.5 (not `experimental`) and become the default in Next.js 17, and `cacheComponents`
  unlocks `export const ensureStatic = "navigation"`, which makes the build fail if a marketing page
  (`/`, `/privacy`, `/terms`) ever stops being fully static.
- **Marketing pages** are prerendered at build time and served from the CDN. Each page exports
  `ensureStatic = "navigation"`; reading `headers()`, `cookies()`, `searchParams` or doing an uncached
  fetch in them is a build error. The 404 page is a static `not-found` segment (shown as `○` in the
  build output).
- **API routes** (`/api/inquiry`, `/api/cron/keepalive`) always run per request:
  - `POST` handlers are never prerendered or cached.
  - A `GET` handler is prerendered _only_ if it touches no request or uncached data. The keep-alive
    `GET` reads `request.headers` (the `CRON_SECRET` check) before anything else and queries Supabase,
    so it always runs at request time. `tests/e2e/api.spec.ts` asserts that the production build
    returns 401 without the secret, which would fail if it were ever prerendered.
  - With Cache Components, route handlers must not export `dynamic` or `runtime`; they use the
    default Node.js runtime, which `supabase-js`, `node:crypto` and Resend need.
- **Security headers** are set for every response in `next.config.ts`, from `lib/security-headers.ts`.
  A CSP with nonces requires per-request rendering, which would make the marketing pages dynamic. The
  policy is therefore static and allows inline scripts, which Next.js needs to hydrate a static page.
  Scripts from other origins stay blocked, except Turnstile and, when it is configured, Plausible.
  **A new third-party script, frame or API must be added there.** Cal.com is not listed because booking
  is a plain link; embedding its widget would need an entry.

- **On Netlify,** the adapter puts prerendered pages in Netlify's cache and runs everything else as one
  function. Internal links are plain `<a>` elements. If `next/link` is ever added, first check
  [opennextjs-netlify#3573](https://github.com/opennextjs/opennextjs-netlify/issues/3573): prefetching
  could repeat without end on Netlify and use up the monthly credits.

## Performance budget

- **First-load JS ceiling: 159 KB gzipped per page** (ARD §8.1, revised 19 Dec 2026). The original
  < 90 KB target cannot be met by any Next.js 16 App Router page: the framework runtime alone is
  134 KB. The ceiling is that measured baseline plus 25 KB for our own code and libraries, so the
  budget constrains what we add, not what the framework ships.
- **Measured breakdown** (Turbopack `next analyze --output`, `/` at commit `3f024cf`, gzip -9):

  | Part                            | KB gzipped |
  | ------------------------------- | ---------- |
  | React DOM                       | 60.4       |
  | Next.js client runtime          | 60.2       |
  | React                           | 9.3        |
  | Turbopack runtime               | 4.1        |
  | **Framework baseline**          | **134.0**  |
  | Our code (app, components, lib) | 2.0        |
  | lucide-react (2 icons)          | 1.3        |
  | Other node_modules              | 0.3        |
  | **First load total**            | **137.5**  |

  Not counted: Next's `noModule` legacy polyfill (38.6 KB), which modern browsers never download.
  Turning `cacheComponents`/`partialPrefetching` off does not change these numbers.

- **Enforcement:** `npm run check:bundle` (in `npm run check` and every CI e2e job) gzips the
  scripts each prerendered page loads and fails above the ceiling; Lighthouse CI also asserts
  `resource-summary:script:size` ≤ 159 KB on the real transfer.
- **The inquiry form** (Phase 6) adds 4 KB to the first load. Consent and analytics (Phase 7) add
  about 2 KB, and the error page (Phase 8) 2 KB, for 147.3 KB in total; the legal pages and the 404 page load 140.2 KB. Zod would add
  another 16 KB, so `lib/schema.ts` is imported dynamically, and Cloudflare's script is third-party:
  both are fetched when the form is within 600 px of the screen.
- **When upgrading Next.js or React:** re-run `npx next analyze --output`, re-measure the
  framework rows above, and update `FRAMEWORK_BASELINE_KB` in `scripts/check-bundle-budget.mjs`
  and this table in the same PR. The 25 KB allowance for our code does not change without an
  owner decision.

## Client/server boundary

- **Sections are Server Components.** Only interactive islands are `"use client"`: `MobileNav`,
  `ScrollProgress`, `ScrollReveal`, `TiltCard`, `HeroTelemetry`, `TickerMarquee`,
  `WorkflowStepper`, `CaseStudyFilter`, `StatCounter`, `InquiryForm`, `KeepQueryOnAnchors`,
  `SmoothSectionLinks`,
  `ConsentBanner`, `CookieSettingsButton` and `Analytics`.
- **Client islands never import `content/` or `config/`.** They receive copy, links and nested
  server-rendered elements (e.g. the drawer's "Book a call" button) as props. `content/site.ts`
  calls `PLACEHOLDER()`, which the bundler treats as a side effect, so importing any of it from a
  client file would ship all page copy to the browser. Measured: removing that import saved 2 KB.
- **Images:** use `getImageProps()` from `next/image` in Server Components (as `Team` does). It
  produces the same optimised AVIF/WebP `srcSet` and lazy loading as `<Image>` but renders a plain
  `<img>`, so the ~6 KB `next/image` client component is not shipped. Use `<Image>` only where a
  client-side feature (e.g. `placeholder="blur"`) is required.

- **Constants shared by both sides** live in `lib/` (e.g. `lib/case-filter.ts`). A Server Component
  that imports a constant from a `"use client"` file gets a reference to it, not its value.

## Contact links

- **"Book a call"** always leads to the inquiry form (`formLink` in `config/site.ts`). The Cal.com link
  (`bookingLink`) appears only in the confirmation and the auto-reply.
- **`TRISYS_PHONE`** is read on the server at build time by `config/phone.ts`. It decides where
  "Call / WhatsApp" goes and whether the contact section shows a number.
- **`MobileContactBar`** is on every page below 768px. The footer's bottom padding and
  `scroll-padding-bottom` in `globals.css` keep content clear of it, and it is hidden while the consent
  banner is open. Change all three together.

## Inquiry form

`components/inquiry/`: `InquiryPanel` (server) passes all copy to `InquiryForm` (client). The behaviour
is in `hooks/useInquiryForm.ts`, and everything that does not need React in `lib/inquiry-client.ts`
and `lib/turnstile-widget.ts`.

- **Validation** uses the API's schema. If that file does not load, the form sends the inquiry anyway
  and shows the field errors the API returns. Client code must take form constants from
  `lib/inquiry-fields.ts`: a normal import of `lib/schema.ts` puts Zod back into the first load.
- **Turnstile** is invisible unless Cloudflare wants the visitor to interact. A token works once and
  expires, so every attempt gets a new one. If the check fails or takes over 30 s, nothing is sent and
  the visitor sees the email address. That happens in the browser, so it leaves no server log.
- **Idempotency key:** kept while the outcome is unknown (no answer, or a 500) and the text is the
  same. An edited inquiry, or one the API refused, gets a new key.
- **Campaign tags** are read from the address bar on sending; nothing is stored in the browser, so no
  consent is needed. `KeepQueryOnAnchors` stops section links from dropping them. They are lost when
  the visitor goes to another page and returns through a link.
- **No JavaScript:** the button is disabled in the server HTML and a `<noscript>` note gives the email.
- **Tests:** `tests/e2e/inquiry-form.spec.ts` replaces the API and Turnstile. `tests/e2e-inquiry/` runs
  the real ones against local Supabase; only Resend is redirected to a local mailbox. Both need
  `npm run build:test`, because the Turnstile site key is fixed at build time.

## Inquiry API

`POST /api/inquiry` takes JSON (`lib/schema.ts`) and answers with `InquiryResponse` (`types/api.ts`).
The route handles HTTP only; the pipeline is `submitInquiry()` in `server/inquiry-service.ts`.

1. Validate (400), honeypot (normal 200, nothing done).
2. Turnstile (403) and, at the same time, a lookup of the idempotency key. A known key returns the
   original 200: a retry's Turnstile token is already spent, so the lookup must not wait for it.
3. Rate limit: 3 stored inquiries per hashed IP per hour (429).
4. Insert. The unique idempotency key catches double clicks that pass step 2 together.
5. Team email and auto-reply in parallel, then the n8n webhook after the response (`after()`).

| Failure                      | Visitor gets | What happens                                                                 |
| ---------------------------- | ------------ | ---------------------------------------------------------------------------- |
| Database down                | 200          | Limit is skipped with a warning; team email is flagged `[DB WRITE FAILED]`   |
| Database and team email down | 500          | Message with the email address; no auto-reply, since nobody has the inquiry  |
| Emails down, row stored      | 200          | Logged as `team_email_failed` / `auto_reply_failed`                          |
| Turnstile down or not set up | 503          | Fails closed with a warning: email address shown, nothing stored             |
| n8n down                     | 200          | Logged as `inquiry_webhook_failed`; not called at all when no row was stored |

- **Services are interfaces** (`SpamGuard`, `RateLimiter`, `InquiryStore`, `EmailService`,
  `InquiryNotifier`). `server/inquiry-deps.ts` picks the real ones; unit tests pass fakes.
- **Upgrading the rate limiter:** it costs one indexed query per inquiry, which is far below what
  Postgres handles. If that changes, implement `RateLimiter` on Upstash Redis and swap it there.
- **The visitor's IP address and country** come from `server/visitor.ts` only, which reads Netlify's
  `context` object. Never read `x-forwarded-for`: a visitor can set it and so avoid the rate limit.
  Without a trusted address (locally, or if Netlify changes something) the limit is skipped and
  `rate_limit_unavailable` with `no_client_ip` is logged; Turnstile and the honeypot still apply.
  **After changing the host, adapt that file.**
- **Logs** are JSON lines with a request ID, also sent as the `X-Request-Id` header. `LogFields` is a
  closed list so that personal data cannot be added by accident, and provider error messages are
  dropped because they can quote the submitted data. The integration tests check every log line.
- **Field errors are codes** (`required`, `too_short`, …); the form maps them to copy. The schema uses
  `zod/mini` because it also ships to the browser.
- **Changing the table:** add a migration with its own `grant`s, then run `npm run db:reset` and
  `npm run db:types`. Supabase no longer grants access to new tables automatically, and the local
  stack is configured the same way, so a missing grant fails the tests.

## Daily job

`GET /api/cron/keepalive` checks `CRON_SECRET` and runs `server/daily-maintenance.ts`: delete `spam`
rows older than 30 days, then email the team the inquiries still `new` after 24 hours. What the team
does with that is in `docs/DEPLOYMENT.md`.

- The two steps are independent. If either fails the job answers 503, so the daily GitHub
  workflow (`.github/workflows/daily-maintenance.yml`) fails and GitHub emails us.
- The workflow retries after an error, and anyone with access can run it by hand. Deleting twice is harmless, and Resend drops the second email
  because its idempotency key is the date plus a hash of the text.

## Page metadata

- **Titles, descriptions and social tags** come from `pageMetadata(seoCopy.<page>, path)`
  (`config/metadata.ts`). Next.js replaces `openGraph` as a whole instead of merging it with the
  layout's, so a page that sets only part of it loses the rest, including the image.
- **A new page** needs: copy in `content/site.ts` with a `seoCopy` entry, a route in
  `config/site.ts` (which also puts it in the sitemap), `ensureStatic = "navigation"`, and an entry in
  the list at the top of `tests/e2e/pages.spec.ts`.
- **JSON-LD** is in `config/structured-data.ts`; render it with `<JsonLd>`, which escapes it.
- **Social image:** `app/opengraph-image.tsx`, drawn at build time. Its font is read while the module
  loads, because an `await` there would make the route dynamic.
- **Icons:** generated from `design/logo-mark.svg` by `npm run icons` and committed.

## Error pages

- `app/error.tsx` replaces a page that failed and keeps header and footer. `app/global-error.tsx` replaces
  the whole document when the layout itself failed. Both show `components/layout/ErrorMessage.tsx`.
- They never show the error. For an error from the server they show its `digest`, a number that is also in
  the function log.
- They are client code on every page, so their copy is in `content/errors.ts`, and they must not import
  `content/site.ts` or `config/site.ts`.

## Consent and analytics

- `lib/consent.ts` is the only place that reads or stores the visitor's choice, in `localStorage` under
  `trisys-consent` (`granted` or `denied`). It is used only when `NEXT_PUBLIC_CONSENT_BANNER=true`.
- `<Analytics>` (in the layout) starts the provider when consent is given, or at once when the banner
  is off. Nothing is requested or stored before that. Withdrawing consent reloads the page, because a
  script that has run cannot be unloaded.
- **Events** go through `trackEvent()` in `lib/analytics.ts`, which does nothing while analytics is off.
  Names are a closed type and take no properties, so no personal data can be added by accident.
  Booking clicks are found through `data-cta="book-call"`.
- **Another provider:** implement `AnalyticsService` like `lib/plausible.ts`, then add its name to the
  environment schema, its origin to the CSP and its description to `privacyCopy()`. If it uses cookies,
  turn the banner on.
- **The Privacy Policy** is built from the same settings: `privacyCopy()` mentions analytics, the stored
  choice and n8n only when they are in use.

## Motion and interactions

Each behaviour is one small hook in `hooks/` plus a thin client component. There is no animation
library.

| Hook               | Used by                            | Behaviour                                               |
| ------------------ | ---------------------------------- | ------------------------------------------------------- |
| `useReducedMotion` | all hooks below                    | Follows the OS setting live; `true` in the server HTML  |
| `useMotionPaused`  | `TickerMarquee`, `HeroTelemetry`   | Page-wide pause, switched by the ticker button          |
| `useInView`        | `WorkflowStepper`, `HeroTelemetry` | Lets timers rest while off screen                       |
| `useAutoCycle`     | `WorkflowStepper`, `HeroTelemetry` | Steps an index on a timer; no timer exists while paused |
| `useCountUp`       | `StatCounter`                      | 0 → 1 progress over 900 ms, once, at 25 % visibility    |
| `useReveal`        | `ScrollReveal` (once per page)     | Reveals `[data-reveal]` elements, 70 ms apart           |
| `usePointerTilt`   | `TiltCard`                         | Up to 3° towards a mouse pointer                        |

- **The server HTML is the finished page.** It holds final figures and no hidden states, so the
  page is complete if JavaScript is off or fails. Hooks add motion after hydration, and only to
  content still below the viewport, so nothing a visitor can already see disappears or resets.
- **To reveal a new element on scroll,** add `data-reveal` to it. The page must render
  `<ScrollReveal />` once. The hook keeps its state in a separate `data-reveal-state` attribute that
  React does not render. If the element has its own hover transition, add that property to the
  `[data-reveal-state="shown"]` rule in `globals.css`.
- **Pausing (WCAG 2.2.2):** the ticker button sets `data-motion="paused"` on `<html>`. A new endless
  CSS animation must be added to the `[data-motion="paused"]` rule in `globals.css`, and a new
  decorative timer must check `useMotionPaused`. `motion.spec.ts` fails if an endless animation keeps
  running after the button is pressed.
- **Reduced motion** turns all of it off. The one exception is deliberate: the workflow toggle
  starts at OFF but a visitor can still switch it on.

## Feature flags

- `FEATURE_CASE_STUDIES`, `FEATURE_TEAM` and `FEATURE_IMPACT` are server-only env vars read through
  `config/features.ts` at build time (pages are static, so flags are baked into the HTML).
- A hidden section also hides every link to it (`visibleLinks()` in `config/site.ts`), so no anchor
  is ever dead. Header and Footer accept a `features` prop for tests.
- To preview a hidden section locally: `FEATURE_CASE_STUDIES=true npm run build && npm start`.
- `FEATURE_IMPACT` hides the impact statistics, whose figures are still placeholders. It stays off in
  production until every figure is verified with real client data. Both test builds switch it on, so its
  tests keep running.
- **Testing optional features:** `npm run test:e2e:flags` builds with case studies, the consent banner
  and analytics on, and runs `tests/e2e-flags/`. CI does the same as a second build in each e2e job. It leaves the
  flagged build in `.next`, so run `npm run build` before `npm start`, `test:e2e` or `lhci`.

## Writing e2e tests for animated content

- Call `revealAll(page)` before `audit(page)` (both in `tests/e2e/fixtures.ts`). axe skips colour
  contrast on transparent elements, so an audit without it passes without checking most of the page.
- Drive timers with `page.clock` rather than waiting in real time.
