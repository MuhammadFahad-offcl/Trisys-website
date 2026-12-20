# trisys-website

Marketing website and inbound inquiry pipeline for **TRISYS — Systems & Innovation** (`trisys.solutions`).

- **Stack:** Next.js 16 (App Router, TypeScript strict) · Tailwind CSS v4 · Zod · Supabase · Resend · Cloudflare Turnstile · Netlify
- **Design source:** [`design/design_final.html`](design/design_final.html)
- **Architecture & requirements:** [`docs/ARD.md`](docs/ARD.md)
- **Implementation plan & owner decisions:** [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)
- **Deployment and daily operation:** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- **Database migrations:** [`supabase/migrations`](supabase/migrations)

## Getting started

Requirements: Node.js ≥ 24.15, npm ≥ 11, Docker (for local Supabase and cross-browser e2e).

```bash
npm ci
cp .env.example .env.local   # fill in values; never commit this file
npx playwright install       # browsers for e2e tests
npm run dev                  # http://localhost:3000
```

Environment variables are validated by [`lib/env-schema.ts`](lib/env-schema.ts) when `next dev` or
`next build` starts. A production build (Netlify's Production context) fails, listing every missing or
malformed variable by name (values are never printed).

## Scripts

| Script                                | What it does                                                                                                               |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                         | Development server                                                                                                         |
| `npm run build` / `start`             | Production build / serve it                                                                                                |
| `npm run lint`                        | ESLint (Next.js + TypeScript rules), zero warnings allowed                                                                 |
| `npm run format:check`                | Prettier check (`npm run format` to fix)                                                                                   |
| `npm run typecheck`                   | `tsc --noEmit`                                                                                                             |
| `npm run test`                        | Vitest unit/component tests with coverage thresholds                                                                       |
| `npm run db:start` / `db:stop`        | Start / stop the local Supabase stack (Docker)                                                                             |
| `npm run db:reset`                    | Recreate the local database from `supabase/migrations/`                                                                    |
| `npm run db:types`                    | Regenerate `types/database.ts` from the local database; run after every migration                                          |
| `npm run test:integration`            | Integration tests against local Supabase (`npm run db:start` first)                                                        |
| `npm run build:test`                  | Production build with Cloudflare's test key, for e2e and Lighthouse; never deploy it                                       |
| `npm run test:e2e:inquiry`            | Inquiry form end to end against local Supabase (`npm run db:start` and `npm run build:test` first)                         |
| `npm run test:e2e`                    | Playwright (Chromium, Firefox, WebKit) against the production build                                                        |
| `npm run test:e2e:docker`             | Same, with browsers hosted in the official Playwright Docker image (see below)                                             |
| `npm run test:e2e:flags`              | Builds with case studies, consent banner and analytics on, and tests them in Docker browsers; leaves that build in `.next` |
| `npm run fidelity`                    | Design vs build screenshots per section at 1440/390px → `test-results/fidelity/` (needs a build and internet)              |
| `bash scripts/verify-deploy.sh <url>` | Checks the headers, caching, pages and API of a deployed site; see `docs/DEPLOYMENT.md`                                    |
| `npm run icons`                       | Regenerates the favicon and app icons from `design/logo-mark.svg`                                                          |
| `npm run lhci`                        | Lighthouse CI budgets against the production build                                                                         |
| `npm run check:links`                 | Finds dead links and anchors in the build, or on a site with `-- <url> --external`                                         |
| `npm run launch-check`                | Lists what must not go public: placeholders, missing variables, test keys; fails until the real content exists             |
| `npm run measure:weight`              | Requests and bytes per visit, for the Netlify credit budget                                                                |
| `npm run load-test`                   | Load test on this machine with stand-in services; never against Netlify (`docs/LOAD_TEST.md`)                              |
| `npm run check`                       | All checks and tests, in order                                                                                             |

E2E and Lighthouse need a test build first (`npm run build:test`); `npm run check` does that for you.

## Local development

### What you need

| Tool                      | Why                                                                     |
| ------------------------- | ----------------------------------------------------------------------- |
| Node.js ≥ 24.15, npm ≥ 11 | Next.js 16, Vitest 5 and Lighthouse CI minimums (`engine-strict` is on) |
| Docker Desktop, running   | Cross-browser e2e on Windows (below) and local Supabase (Phase 5)       |
| Google Chrome or Edge     | Lighthouse CI uses the installed, signed browser                        |
| `gh` CLI (optional)       | Opening PRs and checking CI from the terminal                           |

Start Docker Desktop before `npm run check`; the e2e step and (from Phase 5) the integration step
both talk to Docker and fail fast if it isn't running. The integration step also needs
`npm run db:start` to have been run.

### Docker for Playwright browsers (Windows with Smart App Control)

Windows 11 **Smart App Control** blocks unsigned binaries. That includes Playwright's own Firefox,
WebKit and Chrome-for-Testing builds, so they fail to launch with "Host system is missing
dependencies!" or exit code `0xC0E90002`, even though the files are installed. Check its state in
Windows Security → App & browser control → Smart App Control. Don't turn it off for this project.

Instead:

- `npm run test:e2e:docker` starts the official `mcr.microsoft.com/playwright` image (pinned to the
  installed `@playwright/test` version), runs the browsers inside it, and points them at the app
  running on your machine. `npm run check` already uses this script. Pass Playwright args through,
  e.g. `npm run test:e2e:docker -- --project=webkit`.
- `npm run test:e2e` (browsers on the host) works on machines without Smart App Control and is
  what CI runs on Ubuntu.
- Lighthouse (`npm run lhci`) uses your installed Chrome, which is signed, so it is unaffected.

The first run pulls the Playwright image (about 2 GB). Later runs start in a few seconds.

### Docker for the local Supabase database

The inquiry API is tested against a real Postgres. The Supabase CLI (pinned in `package.json`) runs
it in Docker and applies `supabase/migrations/`:

```bash
npm run db:start           # the first run downloads the images (several minutes)
npm run test:integration   # deletes all rows in the local table before each test
npm run db:reset           # after adding a migration to a database that is already running
npm run db:stop
```

- Smart App Control also blocks the CLI's `supabase.exe`. `scripts/supabase.mjs` notices and runs
  the same version in a Linux container, which it gives access to Docker. Nothing to configure.
- The integration tests call Cloudflare's live test keys, so they need internet. Resend and n8n are
  faked, and the tests refuse to run against any database that is not on `127.0.0.1`.
- To try the form or the API by hand, fill `.env.local` with `SUPABASE_URL=http://127.0.0.1:54321`, the
  `SERVICE_ROLE_KEY` from `node scripts/supabase.mjs status -o env`, and Cloudflare's
  [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) (secret and site
  key; without a site key the form cannot send). Without a Resend
  key the emails fail and are logged; the row is still stored.
- The stack listens on all network interfaces with publicly known keys. Keep real data out of it.

## CI

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every pull request:
gitleaks secret scan (blocking), lint, format, typecheck, unit tests with coverage, `npm audit`,
integration tests, and a production build with Playwright e2e + axe on Chromium, Firefox and
WebKit. `main` is protected: changes land through a pull request with all checks green.
