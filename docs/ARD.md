# TRISYS.solutions Website: Architecture & Requirements Document (ARD)

| | |
|---|---|
| **Product** | TRISYS marketing website + inbound inquiry pipeline |
| **Domain** | `trisys.solutions` |
| **Repo** | `trisys-website` (private) |
| **Owners** | Fahad (pipeline & lead flow), Furqan / Haris (meetings, build) |
| **Status** | Draft v0.1, 19 Dec 2026 |
| **Design source** | `design/design_final.html` |

---

## 1. Purpose

The site is TRISYS's main trust asset for cold outreach into the GCC, Australia/NZ, Europe and the Americas. Most visitors will arrive from a personalised cold email, look for proof that TRISYS is real and competent, and either book a call or send an inquiry.

**The site has three jobs:**
1. Make a founder or COO believe in under 60 seconds that TRISYS can remove an operational bottleneck for them.
2. Turn that belief into a booked call or a submitted inquiry with as little friction as possible.
3. Make sure no inquiry is ever lost, and that each one reaches a co-founder within minutes.

### 1.1 Success metrics

| Metric | Target (first 90 days) |
|---|---|
| Inquiry form → stored + notified | 100% (zero lost leads) |
| Time from submit to team notification | < 1 minute |
| Visitor → inquiry or booking conversion | ≥ 2% of sessions from outreach links |
| Lighthouse (mobile) Performance / Accessibility / SEO / Best Practices | ≥ 95 / 100 / 100 / 100 |
| Largest Contentful Paint (mobile, 4G) | < 2.0 s |
| Spam reaching the inbox | < 1 per week |

### 1.2 Out of scope (v1)
- Client portal or login for clients
- CMS-driven blog (planned for v2, see §11)
- Multi-language content (English only in v1)
- Payments

---

## 2. Users

| User | What they need |
|---|---|
| **Prospect** (founder / COO / ops lead at an SMB or mid-market firm abroad) | Quick clarity on what TRISYS does, proof, a low-commitment way to talk |
| **TRISYS team** | Instant notification of new inquiries, a single place to see and update lead status |
| **Fahad's outreach pipeline** (n8n lead-gen + reply agent) | Inquiries arriving as structured data, tagged with the campaign that brought them |

---

## 3. Backend recommendation

**Verdict: keep Supabase, but change how the form talks to it.**

Supabase is a good choice here: Postgres gives you a real lead table that can grow into a lightweight CRM, it has a free tier, and the Studio UI is enough as an admin panel for v1. Two adjustments are needed.

### 3.1 Don't insert from the browser
The quick Supabase pattern of putting the anon key in the page and calling `insert` directly leaves the table open to scripted spam, offers no rate limiting and no CAPTCHA, and puts your email notification logic in client code.

**Instead:** the form posts to a server endpoint (`/api/inquiry`) on the hosting platform. That endpoint validates, checks spam protection, writes to Supabase with the **service role key (server-only)**, and fires notifications. The `inquiries` table has RLS enabled with **no public policies**, so the anon key can't read or write it at all.

### 3.2 Plan for the free tier pausing
Supabase pauses Free plan projects after about a week of low database activity. A new agency may easily go a week without an inquiry, and a paused project means the form fails. Mitigations, in order of preference:

1. **Email is sent independently of the DB write.** If the insert fails, the notification email still goes out with the full payload, so the lead isn't lost. (Required regardless.)
2. **Keep-alive cron**: a scheduled job (Vercel Cron or GitHub Actions) runs a trivial query every 2–3 days. (Daily since Phase 7; it also deletes old spam and reports waiting inquiries, see `docs/DEPLOYMENT.md`.)
3. **Upgrade to Supabase Pro (~$25/month)** once leads are flowing. This also adds daily backups, which the free tier doesn't include.

### 3.3 Alternatives considered

| Option | Verdict |
|---|---|
| **Supabase + server endpoint** (chosen) | Real database, room to grow into CRM/portal, free to start |
| n8n webhook → Google Sheet + email | Fastest to ship and you already run n8n, but a sheet is a poor long-term lead store and the webhook URL is public. Used here as a **downstream hook**, not the store |
| Formspree / Web3Forms | Zero backend, but data lives with a third party, limited free tier, no lead status workflow |
| Firebase | No advantage over Supabase for this, and NoSQL is a worse fit for lead reporting |

---

## 4. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router, TypeScript)** | Static rendering for the marketing page, Route Handlers for the form API, and the same codebase can later host case-study pages, blog and client portal. (Astro is a lighter option if the site stays a single page.) |
| Styling | **Tailwind CSS** (compiled, *not* the CDN script) | The design already uses Tailwind tokens; the CDN build in the design file is for prototyping only |
| Fonts | `next/font` with Montserrat 600/700 + Source Sans 3 400/600, self-hosted | Removes the Google Fonts request chain and layout shift |
| Icons | Inline SVG (or `lucide-react`) for the ~10 icons used | The Material Symbols variable font is a large download for 10 glyphs |
| Validation | **Zod**, shared between client and server | One schema, same rules both sides |
| Database | **Supabase Postgres** | See §3 |
| Spam protection | **Cloudflare Turnstile** + hidden honeypot field + per-IP rate limit | Invisible to real users, free |
| Transactional email | **Resend** from `hello@trisys.solutions` (verified domain with SPF/DKIM/DMARC) | Team notification + auto-reply to the prospect |
| Booking | **Cal.com** (or Calendly) embed / link | "Book a call" should actually book a call; the co-founder who runs meetings owns the calendar |
| Hosting | **Netlify Free** (Personal or Pro when an upgrade trigger is met) | Allows commercial use. _Changed 20 Dec 2026 from Vercel, whose free plan does not; wherever this document says Vercel, read Netlify. Details and limits: `docs/DEPLOYMENT.md`_ |
| Analytics | **Plausible** or Vercel Web Analytics | Cookieless, so no consent banner needed for EU visitors |
| Automation hook | Optional POST to an **n8n webhook** after each inquiry | Feeds the existing lead pipeline / reply agent |

---

## 5. System architecture

```
                ┌──────────────────────────── Vercel ────────────────────────────┐
 Prospect  ───► │  Next.js static page (/)                                        │
  browser       │      │                                                         │
                │      │ POST /api/inquiry  (JSON + Turnstile token)             │
                │      ▼                                                         │
                │  Route Handler                                                 │
                │   1. Zod validate                                              │
                │   2. Honeypot check                                            │
                │   3. Verify Turnstile token ──────────► Cloudflare Turnstile   │
                │   4. Rate-limit by hashed IP (query Supabase)                  │
                │   5. Insert row  ─────────────────────► Supabase: inquiries    │
                │   6. Send emails (parallel, independent of step 5)             │
                │        ├─ team notification ─────────► Resend → team inbox     │
                │        └─ auto-reply to prospect ────► Resend → prospect       │
                │   7. Fire-and-forget webhook ────────► n8n (optional)          │
                │   8. Return 200 { ok: true }                                   │
                │                                                                │
                │  Vercel Cron (daily) ────────────────► Supabase keep-alive     │
                └────────────────────────────────────────────────────────────────┘
```

**Failure rules**
- Insert fails but email succeeds → return success to the user, log the error, and the email subject is prefixed `[DB WRITE FAILED]` so the team re-enters it.
- Insert and team email both fail → return 500 with a friendly message and the `mailto:` fallback.
- Webhook failure never affects the user response.

---

## 6. Functional requirements

### 6.1 Page sections (from the design)

| ID | Section | Requirement |
|---|---|---|
| FR-1 | Header | Sticky 72 px header, logo, 4 anchor links, "Book a call" CTA; mobile drawer with `aria-expanded` and closes on link click and Esc |
| FR-2 | Hero | H1, sub-copy, two CTAs, 3 stat tiles, animated three-piece SVG system diagram |
| FR-3 | Capabilities ticker | Marquee, pauses on hover, stops under `prefers-reduced-motion` |
| FR-4 | Three pillars | Systems / Innovation / Delivery cards with clipped-corner style |
| FR-5 | Workflow | 3 clickable steps with auto-cycle and an on/off toggle |
| FR-6 | Case studies | Filterable cards (All / Systems / Innovation / Delivery) |
| FR-7 | Impact stats | Count-up numbers on scroll |
| FR-8 | CTA band | "Book a 30-minute call" opens the booking tool |
| FR-9 | Inquiry form | See §6.2 |
| FR-10 | Footer | Links, contact email, Privacy Policy and Terms pages |
| FR-11 | Legal pages | `/privacy` and `/terms` as real pages (currently link to `#contact`) |
| FR-12 | 404 page | Branded, links home |

### 6.2 Inquiry form

| Field | Type | Rules |
|---|---|---|
| Full name | text | Required, 2–120 chars, trimmed |
| Work email | email | Required, valid format, ≤ 254 chars, lower-cased |
| Company / website | text | Optional, ≤ 200 chars |
| Budget / timeline | select | Optional, one of: `15k-30k-4w`, `30k-60k-6w`, `60k-plus-8w`, `unsure` |
| Problem | textarea | Required, 20–4000 chars |
| Consent | checkbox | Required: "I agree to TRISYS contacting me about this inquiry. See Privacy Policy." |
| `website_url` | hidden honeypot | Must be empty |
| Turnstile | widget | Token required |

**Captured automatically:** UTM source/medium/campaign/content, referrer, landing path, country (Vercel geo header), hashed IP, user agent, submitted_at.

**Behaviour**
- Client-side validation with inline per-field errors (not only the single banner in the design); focus moves to the first invalid field.
- Submit button shows a loading state and is disabled during submission to prevent double submits.
- On success: form is replaced with the confirmation message, plus a "Want to skip the wait? Book a call now" link to the booking tool.
- Rate limit: max 3 submissions per hashed IP per hour → HTTP 429 with a friendly message.
- Works with JS disabled as a plain POST fallback (progressive enhancement), or at minimum shows the `mailto:` link.

### 6.3 Notifications
- **Team email** to `hello@trisys.solutions` (or a team alias), subject `New inquiry: {name} · {company} · {budget}`, containing every field, UTM data, country, and a link to the row in Supabase Studio.
- **Auto-reply** to the prospect from `hello@trisys.solutions` confirming receipt, the 1-business-day promise, and the booking link.
- **Optional:** n8n webhook (payload = the stored row, minus IP hash) for Slack/WhatsApp ping and CRM sync.

### 6.4 Lead management (v1)
Done in Supabase Studio: the team updates `status`, `assigned_to` and `notes` on each row. A saved view filters `status = 'new'`.

---

## 7. Data model

```sql
create type inquiry_status as enum
  ('new','contacted','qualified','meeting_booked','proposal_sent','won','lost','spam');

create table public.inquiries (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  full_name        text not null check (char_length(full_name) between 2 and 120),
  work_email       text not null check (char_length(work_email) <= 254),
  company          text check (char_length(company) <= 200),
  budget_timeline  text check (budget_timeline in ('15k-30k-4w','30k-60k-6w','60k-plus-8w','unsure')),
  problem          text not null check (char_length(problem) between 20 and 4000),
  consent          boolean not null,
  consent_at       timestamptz not null default now(),
  -- attribution
  utm_source text, utm_medium text, utm_campaign text, utm_content text,
  referrer text, landing_path text, country text,
  -- abuse control (never store raw IP)
  ip_hash          text,
  user_agent       text,
  -- pipeline
  status           inquiry_status not null default 'new',
  assigned_to      text,
  notes            text,
  updated_at       timestamptz not null default now()
);

alter table public.inquiries enable row level security;
-- No policies: only the service role (server) can read/write.
```

Full migration: `supabase/migrations/0001_inquiries.sql`.

**Retention:** rows marked `spam` are deleted after 30 days; any lead is deleted on request (GDPR / Australian Privacy Act). `ip_hash` = SHA-256(IP + server-side salt).

---

## 8. Non-functional requirements

### 8.1 Performance
- Marketing page is statically rendered; total JS on first load ≤ 159 KB gzipped (measured framework baseline 134 KB + 25 KB for our own code), enforced in CI by `npm run check:bundle` and Lighthouse CI. _Revised 19 Dec 2026 from < 90 KB, which the Next.js 16 + React 19 runtime alone exceeds; see `docs/ARCHITECTURE.md` → Performance budget._
- LCP < 2.0 s, CLS < 0.05, INP < 200 ms on mid-range mobile.
- All animations use `transform`/`opacity` only; the hero card tilt and counters run only when in view.

### 8.2 Accessibility (WCAG 2.2 AA)
Fixes needed relative to the design file:
- Remove `role="status"` from the static hero badge (it isn't a live region).
- Case-study filter: either implement full tab semantics (`role="tab"`, `aria-selected`, arrow keys, `tabpanel`) or drop `role="tablist"` and use buttons with `aria-pressed`.
- Workflow auto-cycle must pause on hover/focus and be off under reduced motion (WCAG 2.2.2).
- Scroll-reveal content must be visible if JS fails (add the hidden state only after JS loads).
- Required fields: add `aria-required`, link errors with `aria-describedby`, announce the result in an `aria-live="polite"` region.
- The marquee duplicate row is `aria-hidden` (already done); also give the ticker a pause control or stop it under reduced motion (already done).
- Visible focus ring on every interactive element, including case-study cards' links.

### 8.3 SEO
- Title, meta description, canonical, Open Graph + Twitter card image (1200×630, brand style).
- `Organization` + `ProfessionalService` JSON-LD with logo, email, `areaServed`.
- `sitemap.xml`, `robots.txt`, favicon set from the three-piece logo.
- One `h1`; headings in order (the footer column titles should be `h2` or plain text, not `h3` under no `h2`).

### 8.4 Security
- Service role key, Resend key, Turnstile secret and IP salt in Vercel env vars only; never prefixed `NEXT_PUBLIC_`.
- Security headers: CSP (allow Turnstile, Cal.com, analytics only), HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
- Escape all user content in emails (no raw HTML injection).
- No PII in application logs.
- Dependabot / Renovate on the repo; branch protection on `main`.

### 8.5 Privacy & compliance
Targeting the EU, UK, Australia/NZ and the US means collecting personal data from people covered by GDPR and similar laws.
- Real Privacy Policy page: what's collected, why, retention, processors (Vercel, Supabase, Resend, Cloudflare, Cal.com), contact for deletion.
- Cookieless analytics, so no cookie banner is needed. If a cookie-based tool is ever added, a consent banner is required first.
- Choose the Supabase project region deliberately (e.g. `eu-central-1` if Europe is the main market) and record it in the Privacy Policy.

---

## 9. Content requirements before launch

These are **blockers**: the design contains placeholder content that must not ship as-is.

| Item | Issue | Action |
|---|---|---|
| Case studies ("42 hrs/wk saved", "$180k/yr saved", "14 warehouses") | Presented as real client results | Replace with real projects (VoxFlow builds can qualify if they're yours to show), label as "Example engagement", or hide the section until real ones exist. Publishing invented results is misleading and can breach consumer-protection law in the markets you're targeting |
| Impact stats ("40–65%", "$150k+") | Already marked `[Placeholder — verify]` | Same as above |
| Hero stats ("30–65% hours reclaimed") | Unverified claims | Rephrase as targets ("Typical target: …") or back with data |
| "Pipeline Active · 99.98%" telemetry | Looks like live data but is static | Keep as decoration but label the card "Illustrative" or reword to non-numeric states |
| Email `hello@trisys-systems.com` | Wrong domain | `hello@trisys.solutions` |
| "A senior systems architect will review" / "NDA available" / "Audited security" | Promises | Keep only what the team will actually deliver |
| Budget ranges ($15k–$60k+) | Pricing decision | Co-founders to confirm |
| © line | — | "© 2026 TRISYS" — add registered company name once registration is done |
| About / team | Missing | Add a short "Who we are" with the three founders; for a new agency, real faces and names build more trust than numbers |

---

## 10. Repository & environments

```
trisys-website/
├─ app/
│  ├─ page.tsx                 # landing page (static)
│  ├─ privacy/page.tsx
│  ├─ terms/page.tsx
│  ├─ api/inquiry/route.ts     # form endpoint
│  ├─ api/cron/keepalive/route.ts
│  ├─ layout.tsx, not-found.tsx, sitemap.ts, robots.ts, opengraph-image.tsx
├─ components/                 # Header, Hero, Ticker, Pillars, Workflow, CaseStudies, Impact, CTA, InquiryForm, Footer
├─ lib/
│  ├─ schema.ts                # Zod inquiry schema (shared)
│  ├─ supabase-admin.ts        # service-role client (server-only)
│  ├─ email.ts                 # Resend templates
│  └─ turnstile.ts
├─ supabase/migrations/        # SQL migrations
├─ design/design_final.html    # source design (reference only)
├─ docs/ARD.md                 # this document
├─ .env.example
└─ README.md
```

| Env | URL | Supabase | Notes |
|---|---|---|---|
| Local | `localhost:3000` | `trisys-dev` project (or local Supabase CLI) | Turnstile test keys |
| Preview | Vercel preview per PR | `trisys-dev` | Emails go to a team test inbox only |
| Production | `trisys.solutions` (+ `www` redirect) | `trisys-prod` | Real keys |

Supabase Free allows 2 active projects, so dev + prod uses the whole allowance.

**Environment variables** (`.env.example`):
```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
TURNSTILE_SECRET_KEY=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
RESEND_API_KEY=
INQUIRY_NOTIFY_TO=hello@trisys.solutions
INQUIRY_FROM=TRISYS <hello@trisys.solutions>
IP_HASH_SALT=
N8N_INQUIRY_WEBHOOK_URL=        # optional
CRON_SECRET=
NEXT_PUBLIC_BOOKING_URL=        # Cal.com link
NEXT_PUBLIC_SITE_URL=https://trisys.solutions
```

**Git workflow:** `main` is production (protected, PR + 1 review); feature branches → Vercel preview → merge.

---

## 11. Milestones

| # | Milestone | Deliverables | Est. |
|---|---|---|---|
| M0 | Setup | Repo, Vercel project, Supabase dev/prod, domain DNS, Resend domain verified | 0.5 day |
| M1 | Static page | Design ported to Next.js components, fonts/icons self-hosted, a11y fixes, responsive QA | 2–3 days |
| M2 | Inquiry pipeline | Migration, API route, Turnstile, rate limit, emails, n8n hook, keep-alive cron | 1–2 days |
| M3 | Launch prep | Real content (§9), privacy/terms, SEO/OG, analytics, Cal.com, Lighthouse pass | 1–2 days |
| M4 | Launch | DNS cut-over, smoke tests, monitoring | 0.5 day |
| v2 | Growth | Individual case-study pages, blog (MDX), lead dashboard behind Supabase Auth, Arabic version for GCC | later |

---

## 12. Acceptance criteria (launch checklist)

- [ ] Submitting a valid inquiry creates exactly one row and delivers both emails within 60 s.
- [ ] With Supabase deliberately unreachable, the team email still arrives (flagged) and the user sees success.
- [ ] Empty/invalid fields show inline errors; nothing is sent.
- [ ] Filled honeypot or missing Turnstile token → rejected, no row, no email.
- [ ] 4th submission from the same IP within an hour → 429.
- [ ] The anon key cannot `select` or `insert` on `inquiries` (verified with a curl test).
- [ ] Lighthouse mobile targets in §1.1 met on production.
- [ ] Keyboard-only and screen-reader (VoiceOver/NVDA) pass of the whole page and form.
- [ ] All animations stop under `prefers-reduced-motion`.
- [ ] No placeholder content from §9 remains.
- [ ] `/privacy`, `/terms`, `sitemap.xml`, `robots.txt`, OG image all live.
- [ ] Keep-alive cron has run successfully at least once.

---

## 13. Open questions

1. Who receives inquiry notifications: one shared inbox, or round-robin between co-founders?
2. Which booking tool and whose calendar (the co-founder who runs meetings)?
3. Confirm budget ranges and whether to show prices at all.
4. Main market for data residency: EU region or US region for Supabase?
5. Which real projects can be shown as case studies at launch?
6. Is an Arabic version needed early for GCC prospects?
