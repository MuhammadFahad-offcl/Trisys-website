# Deployment and operation

> This covers what Phase 7 added. Phase 8 completes it with the step-by-step setup of Supabase,
> Resend, Turnstile and Vercel, and the smoke test after a deploy.

## Daily routine: set the status of every lead

**The team must change the status of each inquiry in Supabase.** Once a day, the site emails a
reminder about every inquiry that is still `new` after 24 hours. This is the safeguard for an
inquiry that was saved but whose team email failed, and it only works if answered leads stop being
`new`.

1. Open Supabase → Table Editor → `inquiries` (the link in the team email, if `SUPABASE_STUDIO_URL`
   is set).
2. Find the row and change its `status`:

   | Status           | Use it when                                                         |
   | ---------------- | ------------------------------------------------------------------- |
   | `new`            | Nobody has replied yet. Set automatically. Triggers the reminder.   |
   | `contacted`      | You have replied.                                                   |
   | `qualified`      | It is a real opportunity.                                           |
   | `meeting_booked` | A call is booked.                                                   |
   | `proposal_sent`  | You have sent a proposal.                                           |
   | `won`            | It became a project.                                                |
   | `lost`           | It did not.                                                         |
   | `spam`           | It is junk. **The row is deleted once the inquiry is 30 days old.** |

- The reminder goes to `INQUIRY_NOTIFY_TO` with the subject
  `[ACTION NEEDED] N inquiries are waiting for a reply`. It comes **every day** until no inquiry is
  waiting, and lists the 50 oldest.
- An inquiry can be up to about 48 hours old before its first reminder: it must be 24 hours old when
  the daily job runs.
- The 30 days count from the day the inquiry arrived, not from the day you marked it. Marking an older
  inquiry as `spam` deletes it, permanently, the next time the job runs.
- No other status is ever deleted automatically.

## The daily job

Vercel Cron calls `/api/cron/keepalive` once a day between 06:00 and 07:00 UTC (`vercel.json`). It
deletes old spam, then checks for waiting inquiries. Its queries also keep a free Supabase project
from being paused for inactivity.

- **Setup:** set `CRON_SECRET` in Vercel to a random string of at least 16 characters. Vercel sends it
  with each call. After changing it, redeploy.
- **Check that it works:** Vercel → project → Settings → Cron Jobs → Run. The log must show status 200
  and the events `spam_cleanup_done` and either `waiting_check_done` or `inquiries_waiting`.
- **When it fails:** it answers 503 and logs `spam_cleanup_failed` or `waiting_check_failed` with a
  reason. Vercel does not retry; the next run is a day later.
- The reminder is sent through Resend, like the team email. If Resend is down for days, both fail. For
  a second, independent notification, use n8n.

## Optional second layer: n8n

Set `N8N_INQUIRY_WEBHOOK_URL` to a workflow that posts to a chat channel. The site calls it for
every stored inquiry, whether or not the emails were sent. The Privacy Policy then mentions it
automatically.

## Analytics: Plausible

1. Create the site `trisys.solutions` in Plausible.
2. Copy the ID from the snippet it shows: `pa-XXXX` in `https://plausible.io/js/pa-XXXX.js`.
3. Set in Vercel, for **Production only**:
   - `NEXT_PUBLIC_ANALYTICS_PROVIDER` = `plausible`
   - `NEXT_PUBLIC_ANALYTICS_ID` = `pa-XXXX`
4. Redeploy: these values are fixed when the site is built.
5. In Plausible → Site settings → Goals, add two custom events with exactly these names:
   `Book a call` and `Inquiry submitted`.

Leave both variables empty to switch analytics off. The content security policy and the Privacy
Policy follow the settings automatically.

**Consent banner:** Plausible uses no cookies, so `NEXT_PUBLIC_CONSENT_BANNER` is `false`. With
`true`, visitors see an Accept / Reject banner, nothing loads until they accept, and the footer shows
"Cookie settings". Change it and redeploy.

## Domain and HTTPS

- In Vercel → Domains, make `trisys.solutions` the primary domain and let `www.trisys.solutions`
  redirect to it. Vercel redirects HTTP to HTTPS by itself.
- The site sends `Strict-Transport-Security` with `includeSubDomains; preload`. Browsers that have
  visited it will refuse plain HTTP on **every** subdomain for two years, so make sure that all
  subdomains support HTTPS **before the first production deploy**.
- Submitting the domain to [hstspreload.org](https://hstspreload.org) is a separate, hard-to-undo step.
  The site does not need it.

## Before launch: legal pages

`/privacy` and `/terms` are drafts and say so at the top. Replace every passage in square brackets in
`content/site.ts`, have both texts reviewed by a lawyer, remove the draft notice, and update the
"Last updated" dates.

After launch, submit `https://trisys.solutions/sitemap.xml` in Google Search Console.
