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
