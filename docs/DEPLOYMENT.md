# Deployment and operation

Setting up for the first time? Go in this order: [accounts](#accounts-to-create-first),
[Netlify](#hosting-netlify-free), [legal pages](#before-launch-legal-pages),
[launch check](#launch-check), [go live](#4-go-live), [smoke test](#smoke-test-after-going-live),
[daily job](#the-daily-job). Something is broken? See the [runbooks](#runbooks).

## Accounts to create first

Collect the values in a password manager. They go into Netlify, never into the repository or a chat.

### Supabase: the production database

1. [supabase.com](https://supabase.com) → **New project**, region **Frankfurt (`eu-central-1`)**. Use this
   project for production only. Create a second one if you want to test the form on previews.
2. **SQL Editor:** paste and run the files in `supabase/migrations/`, in the order of their numbers, each
   file once. Run later migrations the same way, before the code that needs them goes live.
3. Copy the project's API address, `https://….supabase.co` → `SUPABASE_URL`.
4. **Settings → API Keys:** create a **secret key** (`sb_secret_…`) → `SUPABASE_SERVICE_ROLE_KEY`. Do not
   use the older `service_role` key, although our variable is named after it: Supabase plans to retire
   those in early 2027. The site does not use the publishable key.

### Cloudflare Turnstile: spam protection

1. Cloudflare → **Turnstile → Add widget**, mode **Managed**, hostname `trisys.solutions` only.
2. Site key → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, secret key → `TURNSTILE_SECRET_KEY`.

Previews run under another address, so this key does not work there. They use Cloudflare's
[test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/). A production build
refuses those.

### Resend: emails

1. Verify the domain: [Email records for Resend](#email-records-for-resend).
2. **API Keys → Create**, permission **Sending access** → `RESEND_API_KEY`.

The free plan sends 100 emails a day. Each inquiry needs two, so that is 50 inquiries a day.

### The rest

- `IP_HASH_SALT` and `CRON_SECRET`: run `openssl rand -hex 32` in Git Bash, once for each.
- `NEXT_PUBLIC_BOOKING_URL`: the address of the 30-minute event in Cal.com. It is offered after an
  inquiry is sent and in the confirmation email; "Book a call" buttons lead to the form.
- `TRISYS_PHONE` (optional): the business number in international format, without brackets, such as
  `+44 20 7946 0000`. It must be registered with WhatsApp. When set, "Call / WhatsApp" on phones opens a
  chat and the contact section shows the number. When empty, "Call / WhatsApp" leads to the form.

## Hosting: Netlify Free

The site runs on Netlify's Free plan, which allows commercial projects. The domain and its DNS stay
at GoDaddy. Facts about Netlify below were checked in its documentation on **20 December 2026**; if
the Netlify screen says something else, the screen is right.

### 1. Import the repository

1. Netlify → **Add new project** → **Import an existing project** → GitHub → `Trisys-website`.
2. Keep what Netlify detects: production branch `main`, build command `npm run build`, publish
   directory `.next`. These, and Node.js 24, come from `netlify.toml`, so there is nothing to type.
   Do not add a Next.js plugin; Netlify installs and updates it by itself.
3. Deploy. **The first production build is meant to fail**, with a list of the variables that are
   "required in production". That costs nothing. Continue with step 2.
4. **Project configuration → Developer settings → Continuous deployment → Untrusted deploys policy:**
   leave it on **Require approval**. The repository is public, so without this a stranger's pull
   request could run code that reads our variables. Read the change before approving one.

### 2. Add the environment variables

**Project configuration → Environment variables → Add a variable.** For each one choose "Different value
for each deploy context". Never put a value in the repository, an issue, a pull request or a chat.

| Name                                                         | Production                     | Deploy Previews and Branch deploys       |
| ------------------------------------------------------------ | ------------------------------ | ---------------------------------------- |
| `SUPABASE_URL`                                               | production project             | development project, or empty            |
| `SUPABASE_SERVICE_ROLE_KEY` (secret)                         | production project             | development project, or empty            |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`                             | real key                       | Cloudflare's test key                    |
| `TURNSTILE_SECRET_KEY` (secret)                              | real key                       | Cloudflare's test key                    |
| `RESEND_API_KEY` (secret)                                    | production key                 | separate key, or empty (no emails)       |
| `INQUIRY_NOTIFY_TO`                                          | the team address               | a test inbox                             |
| `INQUIRY_FROM`                                               | sender on the verified domain  | same                                     |
| `IP_HASH_SALT` (secret)                                      | long random string             | another random string                    |
| `CRON_SECRET` (secret)                                       | long random string             | another random string                    |
| `NEXT_PUBLIC_SITE_URL`                                       | the address of the live site   | leave it out                             |
| `NEXT_PUBLIC_BOOKING_URL`                                    | Cal.com link                   | same                                     |
| Optional: `TRISYS_PHONE`                                     | the business number            | same, or empty                           |
| Optional: `SUPABASE_STUDIO_URL`, `N8N_INQUIRY_WEBHOOK_URL`   | if used                        | leave them out                           |
| Optional: `NEXT_PUBLIC_ANALYTICS_PROVIDER`, `…_ANALYTICS_ID` | if used, see "Analytics" below | leave them out, so tests are not counted |

- **Never give a production key to the preview contexts.** A preview can run unreviewed code.
- Tick **Contains secret values** for the five marked (secret), and only for those. Netlify fails a
  build that contains a value marked as secret, and `NEXT_PUBLIC_` values are in the page by design.
- **Do not mark `TRISYS_PHONE` as secret.** It is shown on the page, so Netlify would fail the build.
- `.env.example` explains each variable and its format.
- A changed variable takes effect with the next deploy. A new production deploy costs 15 credits, so
  enter them all first.
- The optional section flags `FEATURE_CASE_STUDIES`, `FEATURE_TEAM` and `FEATURE_IMPACT` stay unset
  (off) in production until the real content for each exists. `FEATURE_IMPACT` hides the impact
  statistics and their navigation links.
- **Visibility:** under Project configuration → Access & security, Production is **Public** and
  Deploy Previews are **Private** (previews use Cloudflare's test key and the shared database).

### 3. Check a preview before going live

Open any pull request that changes the site. Netlify comments with a preview address. Previews cost
no deploy credits. Then run, in Git Bash:

```bash
bash scripts/verify-deploy.sh https://deploy-preview-12--your-project.netlify.app
```

Also send one inquiry from the preview, if it has the development database and the test keys, and
check that the row has a `country` and an `ip_hash`. Nothing outside Netlify can prove those two.

### 4. Go live

1. Run **Deploys → Trigger deploy → Deploy project** once all production variables are in.
2. Connect the domain (next section) and wait for **Domain management → HTTPS** to show a certificate.
3. Run the same check with `--production`:
   `bash scripts/verify-deploy.sh https://trisys.solutions --production`
4. Do the [smoke test](#smoke-test-after-going-live), then set up the daily job and the uptime monitor.

### Launch check

`npm run launch-check` lists everything that must not go public: placeholder copy, text in square
brackets, the wrong domain, missing variables, Cloudflare's test keys, and pages hidden from search
engines. It reads the source, the variables and the build in `.next`, and never prints a value.

- **It fails today, on purpose.** It must pass before launch.
- Placeholders count even in a section that is switched off. Replace the example case studies, or delete
  them.
- On your laptop it reports the production variables as missing. That is fine: do not copy the secrets
  there only for this. Netlify's production build refuses missing variables and test keys by itself.
- **Optional:** to make Netlify refuse every production deploy until the whole check passes, add this to
  `netlify.toml`. A failed build costs nothing.

  ```toml
  [context.production]
    command = "npm run build && npm run launch-check"
  ```

### Smoke test after going live

| Step                                                                  | Expected                                               |
| --------------------------------------------------------------------- | ------------------------------------------------------ |
| `bash scripts/verify-deploy.sh https://trisys.solutions --production` | Every line passes                                      |
| `npm run check:links -- https://trisys.solutions --external`          | "No dead links"                                        |
| Send an inquiry from a phone, over mobile data                        | Confirmation on the page                               |
| Look in Supabase → `inquiries`                                        | One new row with `country` and `ip_hash`               |
| Look in both mailboxes                                                | Team email and auto-reply within a minute, not in spam |
| Click "Book a call" in the header, the page and the footer            | The page moves to the inquiry form                     |
| After sending the inquiry, click "Book a call now"                    | The Cal.com page opens                                 |
| With `TRISYS_PHONE`: tap "Call / WhatsApp", then the number itself    | WhatsApp opens with the right number, then the dialler |
| Read the table with the publishable key (command below)               | `401` or `403`. **With `200`, take the site offline**  |
| Actions → Daily maintenance → Run workflow                            | Green                                                  |
| [PageSpeed Insights](https://pagespeed.web.dev), mobile               | Performance at least 95, the others 100                |

```bash
curl -s -o /dev/null -w '%{http_code}\n' -H 'apikey: <publishable key>' \
  'https://<project>.supabase.co/rest/v1/inquiries?select=id'
```

Afterwards, mark the test inquiry as `spam`.

### Check a deploy

`scripts/verify-deploy.sh <url>` compares the deployed site with this repository. Add `--analytics` if
Plausible is on. What a failure means:

| Failure                                            | Meaning                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| A security header is missing                       | Netlify does not apply `headers()` from `next.config.ts`. Do not go live: the page has lost its protection                           |
| A header is sent twice or differs                  | A second place sets it (Netlify UI, `netlify.toml`), or the deploy is older than your checkout. With analytics on, use `--analytics` |
| A page is not served from a cache                  | It became dynamic, or the cache was just cleared. Run it again. If it stays, every visit costs compute credits: do not go live       |
| The script is not cached for a year                | Visitors download it again each time, which costs bandwidth credits                                                                  |
| `/api/inquiry` or the daily job answers 404 or 500 | The server function is missing or crashes: Netlify → Logs → Functions                                                                |
| The daily job answers 200 without the secret       | **Security problem.** Take the deploy offline (see "Roll back")                                                                      |
| 404 page: wrong status or not ours                 | The adapter does not serve `app/not-found.tsx`                                                                                       |
| `X-Robots-Tag` on production                       | Netlify adds `noindex` to previews only. On the real domain it keeps the site out of Google                                          |

On a preview, the browser console also reports that our content security policy blocks Netlify's own
feedback toolbar. That is expected, and the toolbar is not on the live site.

### Domain: records at GoDaddy

**Do not change the nameservers.** The same DNS zone holds the records of the `hello@` mailbox.

1. Netlify → **Domain management → Add a domain** → `trisys.solutions`. Netlify adds `www` by itself.
2. Make `trisys.solutions` the **primary domain**. Netlify then redirects `www` to it, and HTTP to
   HTTPS.
3. Open **Pending DNS verification** next to each domain. **Copy the values shown there.** At the time
   of writing the documentation names these, for comparison only:

   | Type  | Name  | Value                                                  |
   | ----- | ----- | ------------------------------------------------------ |
   | A     | `@`   | the IP address Netlify shows (documented: `75.2.60.5`) |
   | CNAME | `www` | `<your-project>.netlify.app`, as Netlify shows it      |

4. GoDaddy → My Products → `trisys.solutions` → **DNS**:
   - **Replace the existing `A` records of `@`.** On 20 December 2026 there were two, for GoDaddy's
     parking page. Remove domain forwarding too, if it is on. If an old `A` record stays, some
     visitors still get the parking page.
   - **Edit the existing `www` record.** It points to `trisys.solutions`; point it to the Netlify
     address.
   - Leave everything else alone, above all the `MX` record and the `TXT` records.
5. It can take up to a day. Netlify then issues the certificate by itself.

Netlify recommends `www` as the primary domain when the DNS is elsewhere, because an `A` record cannot
pick the nearest server. We keep `trisys.solutions`, the address used in all texts, links and SEO tags.
The cost is a slightly slower connection for some visitors.

### Email records for Resend

Resend → **Domains → Add domain** → `trisys.solutions`, region Ireland (`eu-west-1`). Choose the manual
setup and copy exactly what it shows. On 20 December 2026 it asked for three new records: a DKIM `TXT`
record named `resend._domainkey`, and two `CNAME` records, `send` and `rsend`, that point to Resend's
sending servers. Those are new names and do not touch the mailbox. Resend's record formats change from
time to time, so always copy the values it shows, not the ones in this document.

| Record                     | What is there now (20 December 2026) | What to do                                                                          |
| -------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------- |
| `MX` of `@`                | Google, for the `hello@` mailbox     | **Never change it.** Resend's `MX` belongs to the name `send`, not to `@`           |
| SPF (`TXT` of `@`)         | One `v=spf1` record, for Google      | Leave it. If Resend ever asks for SPF on `@`, **add its `include:` to this record** |
| `CNAME` of `send`, `rsend` | Nothing                              | Add both, as Resend shows them                                                      |
| DKIM (`resend._domainkey`) | Google's key                         | Add Resend's `TXT` next to it, under the name Resend shows. Keep Google's           |
| DMARC (`_dmarc`)           | One record with `p=quarantine`       | Leave it. Do not add a second one                                                   |

A name may have only one SPF and one DMARC record. With two, both stop counting. Because of
`p=quarantine`, mail sent before Resend shows the domain as **Verified** lands in spam.

### HTTPS on every subdomain (HSTS)

- The site sends `Strict-Transport-Security` with `includeSubDomains; preload`. A browser that has
  visited it refuses plain HTTP on **every** subdomain for two years. Before the first visit on the real
  domain, check each subdomain in GoDaddy's list: whatever people open in a browser must have HTTPS.
- **Do not submit the domain to [hstspreload.org](https://hstspreload.org)** until we are sure that
  every subdomain, also a future one, uses HTTPS. Getting off that list takes months. The site does
  not need it.

### The credit budget

Free means **300 credits per billing cycle, for all projects of the account together, with a hard
stop**. The cycle starts on the day the account was opened, not on the 1st of the month.

| What                      | Credits        | 300 credits would buy |
| ------------------------- | -------------- | --------------------- |
| Production deploy         | 15 each        | 20 deploys            |
| Bandwidth                 | 20 per GB      | 15 GB                 |
| Web requests              | 2 per 10,000   | 1.5 million           |
| Function compute          | 10 per GB-hour | 30 GB-hours           |
| Deploy previews           | 0 to deploy    | no limit              |
| Failed builds, roll backs | 0              | no limit              |

Visits to a preview do count as bandwidth and requests.

**What a visit costs.** Measured on 20 December 2026 with `npm run measure:weight` (local build, Chrome,
gzip, scrolled to the end):

| Visit                      | Requests | Size   | Credits | 210 credits are enough for |
| -------------------------- | -------- | ------ | ------- | -------------------------- |
| Home page, first time      | 15       | 270 KB | 0.0085  | 24,000 visits              |
| Home page, again           | 2        | 2 KB   | 0.0005  | 460,000 visits             |
| Privacy Policy, first time | 13       | 234 KB | 0.0074  | 28,000 visits              |
| One inquiry                | 1        | 1 KB   | 0.003   | 70,000 inquiries           |

To recompute: size in GB × 20 + requests × 0.0002. The inquiry assumes one second of a 1 GB function,
which is an estimate. **10,000 first visits cost about 85 credits.** The files that Cloudflare sends for
the spam check do not count.

**What the 270 KB are:** scripts 174 KB, of which React and Next.js are 134 KB; fonts 62 KB; the page 21 KB;
styles 11 KB; the icon 1 KB. There are no photos, and nothing large is left to remove. Photos, for example
of the team, will change this: measure again when they are added.

**Plan:** up to 6 production deploys (90 credits), which leaves 210 for visitors.

- **Every merge into `main` that changes the site is a production deploy.** Collect changes and merge
  them together. `scripts/netlify-ignore.mjs` skips merges that only touch docs, tests or tooling.
- To force a build that was skipped: **Deploys → Trigger deploy → Clear cache and deploy project**.
- Dependabot opens grouped updates once a month. Merge them together with other work.
- Do not use Netlify's Agent Runners or AI features on this account: they spend the same credits.

**Where to look:** Netlify → team dashboard → **Usage & billing**. "Credit balance" shows what is left,
"Credit usage breakdown" shows what used it. Netlify emails the team owner at 50, 75, 90 and 100 %.

| Email | Do this                                                                                            |
| ----- | -------------------------------------------------------------------------------------------------- |
| 50 %  | Compare with the date. Past the middle of the cycle it is fine; before that, look at the breakdown |
| 75 %  | Stop production deploys unless urgent. Decide on an upgrade (triggers below)                       |
| 90 %  | Upgrade now if a prospect is expected this week                                                    |
| 100 % | The site is offline. See "If the site is suspended"                                                |

### When to upgrade

Upgrade as soon as **one** of these happens:

1. More than 70 % of the credits are used before day 20 of the cycle.
2. A client signs.
3. A traffic spike is expected or happening: a campaign, a press mention, a large email send.
4. The first suspension.

**Personal** ($9 a month) gives 1,000 credits and can buy more. **Pro** ($20 a month) gives 3,000 and is
the first plan where the function region can be chosen. Change it under Usage & billing → Change plan.

### If the site is suspended

- **What visitors see:** a Netlify page saying "Site not available", on every address. The form is gone
  too, so inquiries are lost. The `hello@` mailbox keeps working.
- **How you notice:** Netlify's 100 % email, the uptime monitor, and the failed daily job.
- **Get it back now:** Usage & billing → Change plan → Personal or Pro. The change is immediate.
- **Or wait:** it comes back by itself when the next cycle starts. The Free plan cannot buy credits.
- Then find the cause in the credit usage breakdown.

### Uptime monitor

Use a free monitor, for example [UptimeRobot](https://uptimerobot.com) or
[Better Stack](https://betterstack.com). Reports differ on whether their free plans allow business use,
so read the terms when you sign up.

- Type HTTP(S), address `https://trisys.solutions/robots.txt`, every 5 minutes, alert by email.
- Use `robots.txt`, not the home page. A check every 5 minutes is 8,640 requests a month, and the small
  file keeps that under 3 credits. It goes offline together with the rest of the site.
- It does not check the form. The daily job does that for the server function and the database.

### Bots and bandwidth

- `app/robots.ts` asks the crawlers that only collect AI training data to stay away. Search engines and
  AI assistants that link to their sources are still welcome. To change that, edit the list there.
- `robots.txt` is only a request. If one address or country causes the traffic, block it under
  **Project configuration → Firewall traffic rules**, which the Free plan includes.
- Scripts, styles and fonts are cached by the browser for a year, so a returning visitor downloads
  almost nothing. Pages come from Netlify's cache without running a function.
- Keep images small and use `next/image`. The site currently has no photos at all.
- **Never run a load test against Netlify.** It would use up the credits and take the site offline.

### Roll back a bad deploy

1. **Deploys** → open the last good production deploy → **Publish deploy**. It is live at once, and costs
   nothing.
2. The next merge into `main` publishes a new version again. To prevent that until the fix is ready,
   choose **Lock to stop auto publishing** on the published deploy. Unlock it afterwards.
3. Undo the change in Git with a pull request.

An old deploy keeps the environment variables it was built with. After replacing a leaked key, never go
back to a deploy from before the change. A roll back does not undo database migrations.

### Why the form is processed in Ohio

On the Free and Personal plans, Netlify runs functions in Ohio (`cmh`). Choosing another region, such as
Frankfurt, needs Pro. The database is in Frankfurt (`eu-central-1`).

- **Pages are not affected.** They come from the nearest Netlify server.
- **The form is a little slower.** Each inquiry asks the database three times in a row, and each trip
  from Ohio to Frankfurt and back takes about 0.1 s. Expect roughly half a second extra on top of the
  spam check and the emails. This is an estimate; we have not measured it on Netlify.
- **Personal data passes through the United States** on its way to Frankfurt. The Privacy Policy says
  so. The lawyer who reviews it should confirm the wording.
- **Recommendation:** keep the database in Frankfurt and accept the delay. Moving the database to the US
  would save half a second and store the data of European prospects there. After an upgrade to Pro, set
  Project configuration → Cloud compute → Functions → Region to `fra`, redeploy, and update the Privacy
  Policy.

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

The GitHub workflow `.github/workflows/daily-maintenance.yml` calls `/api/cron/keepalive` once a day
shortly after 06:00 UTC. It deletes old spam, then checks for waiting inquiries. Its queries also keep a
free Supabase project from being paused for inactivity.

- **Setup:** GitHub → repository → Settings → Secrets and variables → Actions → New repository secret:
  - `CRON_SECRET`: the same value as in Netlify's Production context, at least 16 characters.
  - `SITE_URL`: the primary domain with `https://`, for example `https://trisys.solutions`.
- **Until both exist, the job fails every day and GitHub emails you.** Before launch you can switch it off
  under Actions → Daily maintenance → … → Disable workflow. **Enable it at launch.**
- **Check that it works:** Actions → Daily maintenance → Run workflow. It must turn green. Netlify →
  Logs → Functions must show `spam_cleanup_done` and either `waiting_check_done` or `inquiries_waiting`.
- **When it fails,** GitHub emails the person who created the workflow or last enabled it. Check that
  Actions emails are on in your GitHub notification settings. What the message means:

  | In the job log           | Cause                                                                                    |
  | ------------------------ | ---------------------------------------------------------------------------------------- |
  | `401`                    | The two `CRON_SECRET` values differ, or Netlify has not been redeployed since the change |
  | `503`                    | Supabase or Resend failed. The function log names the step and the reason                |
  | `got 301`                | `SITE_URL` is not the primary domain                                                     |
  | `404`, or cannot connect | The site is suspended or offline                                                         |

- **GitHub switches the schedule off after 60 days without activity in a public repository.** To switch it
  on again: Actions → Daily maintenance → **Enable workflow**. Put a reminder in the calendar for every
  month: open that page and check that the last run is from today. While it is off, nobody is reminded
  of waiting inquiries, and Supabase can pause the database after about a week.
- GitHub can start the job late, or rarely skip a day. Both are harmless.
- The reminder is sent through Resend, like the team email. If Resend is down for days, both fail. For
  a second, independent notification, use n8n.

## Optional second layer: n8n

Set `N8N_INQUIRY_WEBHOOK_URL` to a workflow that posts to a chat channel. The site calls it for
every stored inquiry, whether or not the emails were sent. The Privacy Policy then mentions it
automatically.

## Analytics: Plausible

**Off until the owners decide.** To turn it on:

1. Create the site `trisys.solutions` in Plausible.
2. Copy the ID from the snippet it shows: `pa-XXXX` in `https://plausible.io/js/pa-XXXX.js`.
3. Set in Netlify, for the **Production** context only:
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

## Before launch: legal pages

`/privacy` and `/terms` are drafts and say so at the top. Replace every passage in square brackets in
`content/site.ts`, have both texts reviewed by a lawyer, remove the draft notice, and update the
"Last updated" dates.

After launch, submit `https://trisys.solutions/sitemap.xml` in Google Search Console.

Then run the [launch check](#launch-check). The domain's public DNS records suggest that the `hello@`
mailbox is at Google. Confirm that before naming the provider in the Privacy Policy.

## Runbooks

Logs: Netlify → **Logs → Functions**. Each line has an event name and a request ID, and never contains
personal data.

### An inquiry did not arrive

Ask when it was sent and what the page showed. Then look in this order:

1. **Supabase → `inquiries`.** If the row is there, only the email is missing: answer the lead, then see
   [Resend is failing](#resend-is-failing).
2. **The spam folder** of the mailbox.
3. **The function log** at that time:

   | Event                                    | Meaning                                                                             | What to do                                                                          |
   | ---------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
   | No line at all                           | The request never arrived: Turnstile failed in the browser, or the site was offline | Send a test inquiry. Check that the Turnstile widget allows the domain              |
   | `spam_check_unavailable`                 | Cloudflare is down, or the secret key is wrong                                      | With the reason `invalid-input-secret`: correct `TURNSTILE_SECRET_KEY` and redeploy |
   | `inquiry_spam_rejected`                  | Cloudflare took the visitor for a bot                                               | Nothing for a single case. For many, check that both keys belong to the same widget |
   | `inquiry_rate_limited`                   | More than 3 in an hour from one address, for example one office                     | They can write to `hello@`                                                          |
   | `inquiry_honeypot`                       | A hidden field was filled in, which people cannot see                               | Nothing                                                                             |
   | `inquiry_insert_failed`                  | The database refused or did not answer                                              | [Supabase is paused or down](#supabase-is-paused-or-down)                           |
   | `team_email_failed`, `auto_reply_failed` | The email failed                                                                    | [Resend is failing](#resend-is-failing)                                             |
   | `rate_limit_unavailable`, `no_client_ip` | Netlify no longer tells us the visitor's address                                    | The form works, with less protection. Adapt `server/visitor.ts`                     |
   | `inquiry_unexpected_error`               | A bug                                                                               | [Roll back](#roll-back-a-bad-deploy) if it began with a deploy                      |

### Supabase is paused or down

**Signs:** team emails with `[DB WRITE FAILED]` in the subject, a failed daily job with 503, or an email
from Supabase. The team still gets every inquiry by email, as long as Resend works.

1. Supabase pauses a free project after about a week without activity. Open the dashboard → the project →
   **Resume project**. Its documentation allows this for up to a year after the pause.
2. If it is not paused, look at [status.supabase.com](https://status.supabase.com).
3. Run the daily job by hand. It must turn green.
4. **Enter the leads from the `[DB WRITE FAILED]` emails into the table by hand.** They are nowhere else.
5. If it was paused, the daily job was not running. Check that its schedule is enabled.

### Resend is failing

**Signs:** `team_email_failed` in the log. Its reason says why:

| Reason                 | Cause                                                      | What to do                                                         |
| ---------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ |
| `http_429`             | The 100 emails of the day are used up, or too many at once | Wait until midnight UTC, or upgrade Resend                         |
| `http_401`, `http_403` | The key was deleted, or the domain is not verified         | Check both in Resend. Change a new key in Netlify and redeploy     |
| `not_configured`       | A variable is missing                                      | Check `RESEND_API_KEY`, `INQUIRY_FROM` and `INQUIRY_NOTIFY_TO`     |
| Anything else          | Resend is probably down                                    | Look at the status page linked on [resend.com](https://resend.com) |

Until it works again, **look into Supabase → `inquiries` every few hours.** The daily reminder goes through
Resend as well, so it does not arrive either. Failed emails are not sent again later.

### The site is suspended

Every address shows "Site not available". See [If the site is suspended](#if-the-site-is-suspended).

### A secret leaked

Replace it first and look for the cause afterwards. Deleting the commit or the message is not enough.

1. **Create a new value** and enter it in Netlify, Production context:

   | Secret                      | Where to replace it                                                                          |
   | --------------------------- | -------------------------------------------------------------------------------------------- |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API Keys: create a second secret key                                   |
   | `RESEND_API_KEY`            | Resend → API Keys: create a second key                                                       |
   | `TURNSTILE_SECRET_KEY`      | Cloudflare → Turnstile → Settings → Rotate Secret Key. The old one still works for two hours |
   | `CRON_SECRET`               | A new random value, in Netlify **and** in the GitHub secrets                                 |
   | `IP_HASH_SALT`              | A new random value. The rate limit starts again from zero                                    |

2. **Redeploy:** Deploys → Trigger deploy → Deploy project. Send a test inquiry.
3. **Delete the old key** at Supabase or Resend. Until then it keeps working. Delete a leaked Supabase
   key at once, even before step 2: it can read every inquiry. In the meantime the form sends emails only.
4. Look for misuse: Supabase → Logs, Resend → Emails.
5. **If the Supabase key leaked, personal data may have been exposed.** Under the GDPR that can have to be
   reported within 72 hours. Ask the lawyer the same day.
6. Never roll back to a deploy from before the change: it still uses the old value.
