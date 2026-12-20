# Load test

Run on 20 December 2026 with `npm run build:test` and `npm run load-test`, on one laptop: Intel
i5-1335U, 12 threads, 16 GB, Windows 11, Node.js 26, **on battery**. The server and the load generator
shared that laptop.

**Never run this against Netlify.** It would use up the monthly credits and take the site offline. The
script takes no address for that reason.

## Results

| Test                                                          | Requests | Errors | p50    | p95    | p99    | Target       |
| ------------------------------------------------------------- | -------- | ------ | ------ | ------ | ------ | ------------ |
| Home page: 10,000 visitors, 500 at once, 14 files each        | 140,000  | **0**  | 506 ms | 1.6 s  | 2.5 s  | 0 errors: ✅ |
| `/api/inquiry`: 50 a second for 60 s, at random moments       | 3,000    | **0**  | 632 ms | 663 ms | 684 ms | 800 ms: ✅   |
| `/api/inquiry`: 50 at the same instant, 20 times (extra test) | 1,000    | **0**  | 715 ms | 752 ms | 754 ms | none         |

All 4,005 inquiries (5 to warm up) were stored exactly once and emailed exactly twice.

- **The burst is close to the limit.** In earlier runs on the same day its p95 was 833 to 843 ms, over
  800 ms. With the same number of inquiries spread out, the p95 was 659 to 665 ms each time.
- **The home page times say little about the real site.** They show one laptop sending 14 MB a second to
  itself. On Netlify these files come from its CDN and never reach our code.

## How it works

- `scripts/load-test.mjs` starts the production build and sends the requests. The home page visits use
  autocannon. The inquiries do not, because autocannon sends a whole second's worth at once.
- **Supabase, Turnstile and Resend are stand-ins on the same laptop.** A preload redirects every request
  the server makes to them, so nothing can leave the machine. They wait 110, 100 and 250 ms, which are
  estimates. Waiting for them is about 580 ms of each inquiry, and Windows rounds each wait up.
- **The rate limit runs but never applies,** because the stand-in database reports no earlier inquiries.
- Not covered: the real services, a function's cold start on Netlify, and the network to the visitor.

## What limits the real site

The free plans, not the code:

| Limit                     | Reached at                                                         | What happens                                                                       |
| ------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Netlify Free, 300 credits | About 24,000 first visits in a cycle that also has 6 deploys       | **The whole site goes offline** until the next cycle or an upgrade                 |
| Resend Free, 100 a day    | 50 inquiries in a day, because each sends two emails               | Inquiries are still stored, but no emails go out until midnight UTC                |
| Resend, requests a second | Many inquiries at once; 50 a second would need 100 emails a second | Some emails are refused. The inquiry is stored, and the daily job reports it later |

- **10,000 visitors in one cycle fit the plan:** about 85 credits. `docs/DEPLOYMENT.md` has the
  calculation.
- **Upgrade before a campaign that could bring more than 20,000 visitors.**
- A bot can use up the credits too. Netlify's 75 % email is the warning: block the source with a
  firewall rule, or upgrade.
