# Architecture

> Living document. The full version (folder structure, how to add a page, section, API route or
> service) is completed in Phase 8; sections are added as each phase lands.

## Rendering

- **Why `cacheComponents` and `partialPrefetching` are on:** both are stable top-level options in
  Next.js 16.5 (not `experimental`) and become the default in Next.js 17, and `cacheComponents`
  unlocks `export const ensureStatic = "navigation"`, which makes the build fail if a marketing page
  (`/`, `/privacy`, `/terms`) ever stops being fully static.
- **Marketing pages** are prerendered at build time and served from the CDN. Each page exports
  `ensureStatic = "navigation"`; reading `headers()`, `cookies()`, `searchParams` or doing an uncached
  fetch in them is a build error. The 404 page is a static `not-found` segment (shown as `○` in the
  build output).
- **API routes** (`/api/inquiry`, `/api/cron/keepalive`, Phase 5) always run per request:
  - `POST` handlers are never prerendered or cached.
  - A `GET` handler is prerendered _only_ if it touches no request or uncached data. The keep-alive
    `GET` reads `request.headers` (the `CRON_SECRET` check) before anything else and queries Supabase,
    so it always runs at request time. An integration test asserts it returns 401 without the
    secret, which would fail if it were ever prerendered.
  - With Cache Components, route handlers must not export `dynamic` or `runtime`; they use the
    default Node.js runtime, which `supabase-js`, `node:crypto` and Resend need.
- **Content Security Policy (Phase 7):** nonce-based CSP requires per-request rendering, which would
  make the marketing pages dynamic. The CSP will therefore be a static header set in `next.config.ts`
  (no nonces), so pages stay static.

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
- **When upgrading Next.js or React:** re-run `npx next analyze --output`, re-measure the
  framework rows above, and update `FRAMEWORK_BASELINE_KB` in `scripts/check-bundle-budget.mjs`
  and this table in the same PR. The 25 KB allowance for our code does not change without an
  owner decision.

## Client/server boundary

- **Sections are Server Components.** Only interactive islands are `"use client"` (today:
  `MobileNav`, `ScrollProgress`; Phase 4 adds workflow, filter, counters, telemetry and tilt).
- **Client islands never import `content/` or `config/`.** They receive copy, links and nested
  server-rendered elements (e.g. the drawer's "Book a call" button) as props. `content/site.ts`
  calls `PLACEHOLDER()`, which the bundler treats as a side effect, so importing any of it from a
  client file would ship all page copy to the browser. Measured: removing that import saved 2 KB.
- **Images:** use `getImageProps()` from `next/image` in Server Components (as `Team` does). It
  produces the same optimised AVIF/WebP `srcSet` and lazy loading as `<Image>` but renders a plain
  `<img>`, so the ~6 KB `next/image` client component is not shipped. Use `<Image>` only where a
  client-side feature (e.g. `placeholder="blur"`) is required.

## Feature flags

- `FEATURE_CASE_STUDIES` and `FEATURE_TEAM` are server-only env vars read through
  `config/features.ts` at build time (pages are static, so flags are baked into the HTML).
- A hidden section also hides every link to it (`visibleLinks()` in `config/site.ts`), so no anchor
  is ever dead. Header and Footer accept a `features` prop for tests.
- To preview a hidden section locally: `FEATURE_CASE_STUDIES=true npm run build && npm start`.
