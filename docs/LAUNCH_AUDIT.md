# Launch audit

Checked on 20 December 2026 against the production build on a local machine and in CI. Nothing has been
checked on Netlify or on the real domain yet.

- **Done:** built and tested.
- **Needs input:** built, but the owner must supply something.
- **Flagged:** works, with a risk or a decision to look at.

## The 20 items

| #   | Item              | Status          | Evidence, and what is missing                                                                                                                    |
| --- | ----------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Privacy policy    | **Needs input** | `/privacy`, `content.test.ts`. Missing: company details, legal basis, retention period, mailbox provider, transfer safeguards, lawyer's review   |
| 2   | Terms             | **Needs input** | `/terms`. Missing: liability clause, governing law, lawyer's review                                                                              |
| 3   | Secrets           | Done            | Secret scan in CI; `.env*` ignored by Git; no server variable name in `.next/static`; server modules import `server-only`                        |
| 4   | HTTPS             | **Needs input** | HSTS and the other headers: `pages.spec.ts`. Redirects and certificate need the real domain: `verify-deploy.sh --production`                     |
| 5   | Cookie consent    | Done            | Banner built and tested (`consent.spec.ts`). Off, because nothing needs consent: "no cookie banner, analytics or stored data by default"         |
| 6   | SEO tags          | Done            | `pages.spec.ts`: own title, description and canonical per page                                                                                   |
| 7   | Social image      | Done            | `pages.spec.ts`: "the social image is a 1200×630 PNG"                                                                                            |
| 8   | Favicons          | Done            | `pages.spec.ts`: "every icon exists"                                                                                                             |
| 9   | Sitemap, robots   | **Flagged**     | `pages.spec.ts`. `robots.txt` also turns away crawlers that collect AI training data: confirm that this is wanted                                |
| 10  | Alt text          | Done            | `sections.spec.ts`: "every image has alt text, SVGs are hidden or labelled"                                                                      |
| 11  | Image compression | Done            | The site has no photos. The same test fails above 200 KB; team photos will go through `next/image`                                               |
| 12  | Page speed        | Done            | 147.3 KB of JavaScript, budget 159 KB (`check:bundle`). Lighthouse budgets run in CI for all three pages                                         |
| 13  | Contrast          | Done            | `contrast.test.ts` for every colour pair; axe on every page, the error pages included                                                            |
| 14  | Mobile            | Done            | No sideways scrolling from 320 to 1440 px (`layout.spec.ts`, `pages.spec.ts`); 44 px tap targets. Not tried on a real phone                      |
| 15  | 404 page          | Done            | `pages.spec.ts`. New: branded error pages, `error-pages.spec.ts`                                                                                 |
| 16  | Broken links      | Done            | `npm run check:links` in CI: 4 pages, 167 links and files, none dead. The booking link needs a check once it exists                              |
| 17  | Form validation   | Done            | `inquiry-form.spec.ts` (browser), `inquiry.test.ts` (server)                                                                                     |
| 18  | Spam protection   | **Needs input** | Honeypot, Turnstile and rate limit: `inquiry.test.ts`, `inquiry.spec.ts`. Missing: real Turnstile keys. A production build refuses the test keys |
| 19  | Analytics         | **Flagged**     | Plausible is built, tested and off. Decide whether to use it                                                                                     |
| 20  | One clear CTA     | **Needs input** | `sections.spec.ts`: "one dominant primary CTA above the fold". Missing: the Cal.com address. Until then the buttons lead to the form             |

## Acceptance criteria (ARD §12)

| Criterion                                               | Result           | Evidence                                                                                                   |
| ------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------- |
| One inquiry makes one row and two emails within 60 s    | Pass, locally    | "a submitted inquiry is stored once and both emails go out". Real delivery: smoke test                     |
| Supabase down: team email arrives, visitor sees success | Pass             | "emails the team with a flagged subject when the database is unreachable"                                  |
| Invalid fields show errors, nothing is sent             | Pass             | "empty form: every required field says what is missing, nothing is sent"                                   |
| Honeypot or missing token: no row, no email             | Pass, as decided | A missing token is refused. The honeypot answers with a normal success and stores nothing (owner decision) |
| 4th inquiry within an hour gets 429                     | Pass             | "the 4th inquiry within an hour is refused and the form keeps its text"                                    |
| The anon key cannot read or write                       | Pass, locally    | `database-access.test.ts`. Repeat on the production project: smoke test                                    |
| Lighthouse targets on production                        | **Open**         | CI checks them on a build there. Measure the live site after launch                                        |
| Keyboard and screen reader                              | **Partly open**  | Keyboard and axe are tested. **Nobody has gone through the site with a screen reader yet**                 |
| Reduced motion stops all animation                      | Pass             | `motion.spec.ts`, `sections.spec.ts`                                                                       |
| No placeholder content                                  | **Fail**         | `npm run launch-check` lists 20 places. Expected until the real content exists                             |
| Legal pages, sitemap, robots, social image live         | **Open**         | All exist in the build; nothing is deployed yet                                                            |
| The daily job has run once                              | **Open**         | Needs the live site and the two GitHub secrets                                                             |
