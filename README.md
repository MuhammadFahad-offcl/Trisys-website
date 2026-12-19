# trisys-website

Marketing website and inbound inquiry pipeline for **TRISYS — Systems & Innovation** (`trisys.solutions`).

- **Stack:** Next.js 16 (App Router, TypeScript strict) · Tailwind CSS v4 · Zod · Supabase · Resend · Cloudflare Turnstile · Vercel
- **Design source:** [`design/design_final.html`](design/design_final.html)
- **Architecture & requirements:** [`docs/ARD.md`](docs/ARD.md)
- **Implementation plan & owner decisions:** [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)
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
`next build` starts. A production build (`VERCEL_ENV=production`) fails, listing every missing or
malformed variable by name (values are never printed).

## Scripts

| Script                     | What it does                                                                   |
| -------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`              | Development server                                                             |
| `npm run build` / `start`  | Production build / serve it                                                    |
| `npm run lint`             | ESLint (Next.js + TypeScript rules), zero warnings allowed                     |
| `npm run format:check`     | Prettier check (`npm run format` to fix)                                       |
| `npm run typecheck`        | `tsc --noEmit`                                                                 |
| `npm run test`             | Vitest unit/component tests with coverage thresholds                           |
| `npm run test:integration` | Integration tests against local Supabase (from Phase 5)                        |
| `npm run test:e2e`         | Playwright (Chromium, Firefox, WebKit) against the production build            |
| `npm run test:e2e:docker`  | Same, with browsers hosted in the official Playwright Docker image (see below) |
| `npm run lhci`             | Lighthouse CI budgets against the production build                             |
| `npm run check`            | Everything above, in order                                                     |

E2E and Lighthouse need a production build first (`npm run build`); `npm run check` does that for
you.

### Windows with Smart App Control

Smart App Control blocks Playwright's own Firefox, WebKit and Chrome-for-Testing builds (launch
fails with "Host system is missing dependencies" or exit code `0xC0E90002`). On such machines:

- run e2e with `npm run test:e2e:docker` (Docker Desktop must be running), which `npm run check`
  already uses;
- Lighthouse uses your installed, signed Google Chrome automatically.

## CI

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every pull request:
gitleaks secret scan (blocking), lint, format, typecheck, unit tests with coverage, `npm audit`,
integration tests, and a production build with Playwright e2e + axe on Chromium, Firefox and
WebKit. `main` is protected: changes land through a pull request with all checks green.
