import { createClient } from "@supabase/supabase-js";

import type { Database } from "../../types/database";
import { expect, test } from "../e2e/fixtures";
import { fillInquiry, inquiryForm, VISITOR } from "../e2e/inquiry-page";
import { emptyMailbox, readMailbox } from "./mailbox";

/**
 * The whole path, with nothing replaced except Resend: the real Turnstile widget and
 * siteverify with Cloudflare's test keys, the production server, and local Supabase.
 */

// scripts/e2e-inquiry.mjs sets both, and refuses any database that is not local.
const db = createClient<Database>(
  process.env.SUPABASE_URL ?? "",
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
);

async function storedRows() {
  const { data, error } = await db.from("inquiries").select();
  if (error) throw new Error(error.message);
  return data;
}

test.use({ turnstile: "real" });

test.beforeEach(async ({ expectedConsole }) => {
  // Firefox warnings about Cloudflare's own script, and about Playwright's.
  expectedConsole.push(/Permissions Policy.+challenges\.cloudflare\.com/);
  expectedConsole.push(/Layout was forced before.+debugger eval code/);
  const { error } = await db.from("inquiries").delete().not("id", "is", null);
  if (error) throw new Error(error.message);
  await emptyMailbox();
});

test("a submitted inquiry is stored once and both emails go out", async ({ page }) => {
  await page.goto("/?utm_source=outreach&utm_campaign=gcc-q1");
  // Section links are how most visitors reach the form; they must not lose the campaign.
  await page.getByRole("contentinfo").getByRole("link", { name: "Client Inquiry Form" }).click();
  await expect(page).toHaveURL(/\/\?utm_source=outreach&utm_campaign=gcc-q1#contact$/);

  const form = inquiryForm(page);
  await fillInquiry(form);
  await form.getByLabel("Company / Website").fill("prospect.example");
  await form.getByLabel("Estimated budget / timeline").selectOption("30k-60k-6w");
  // Two clicks in one go: still one inquiry.
  await form.getByRole("button", { name: "Send inquiry" }).dblclick();

  const confirmation = page.locator("#inquiry-confirmation");
  await expect(confirmation).toContainText("Inquiry received.", { timeout: 30_000 });
  await expect(form).toHaveCount(0);

  const rows = await storedRows();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    full_name: VISITOR.fullName,
    work_email: VISITOR.workEmail,
    company: "prospect.example",
    budget_timeline: "30k-60k-6w",
    problem: VISITOR.problem,
    consent: true,
    utm_source: "outreach",
    utm_campaign: "gcc-q1",
    landing_path: "/",
    country: "AE",
    status: "new",
  });
  expect(rows[0]?.ip_hash).toMatch(/^[0-9a-f]{64}$/);

  const mails = await readMailbox();
  expect(mails.map((mail) => mail.to).sort()).toEqual([VISITOR.workEmail, "team@trisys.example"]);
  const teamMail = mails.find((mail) => mail.to === "team@trisys.example");
  expect(teamMail).toMatchObject({ reply_to: VISITOR.workEmail });
  expect(teamMail?.text).toContain(VISITOR.problem);
});

test("the 4th inquiry within an hour is refused and the form keeps its text", async ({
  page,
  expectedConsole,
}) => {
  expectedConsole.push(/status of 429/);
  const problem = (n: number) => `Inquiry number ${n}: ${VISITOR.problem}`;
  for (const n of [1, 2, 3]) {
    // The query makes each visit a new page load; a changed #fragment alone would not.
    await page.goto(`/?visit=${n}#contact`);
    await fillInquiry(inquiryForm(page), { problem: problem(n) });
    await inquiryForm(page).getByRole("button", { name: "Send inquiry" }).click();
    await expect(page.locator("#inquiry-confirmation")).toBeVisible({ timeout: 30_000 });
  }
  await page.goto("/?visit=4#contact");
  const form = inquiryForm(page);
  await fillInquiry(form, { problem: problem(4) });
  await form.getByRole("button", { name: "Send inquiry" }).click();
  await expect(form.locator("[data-form-failure]")).toContainText("try again in an hour", {
    timeout: 30_000,
  });
  await expect(form.getByLabel(/^What bottleneck/)).toHaveValue(problem(4));
  expect(await storedRows()).toHaveLength(3);
});

test("a filled honeypot looks like a success but leaves nothing behind", async ({ page }) => {
  await page.goto("/#contact");
  const form = inquiryForm(page);
  await fillInquiry(form);
  await form
    .locator('input[name="website_url"]')
    .evaluate((input: HTMLInputElement) => (input.value = "https://spam.example"));
  await form.getByRole("button", { name: "Send inquiry" }).click();
  await expect(page.locator("#inquiry-confirmation")).toBeVisible({ timeout: 30_000 });
  expect(await storedRows()).toEqual([]);
  expect(await readMailbox()).toEqual([]);
});
