import type { Page } from "@playwright/test";

import type { InquiryErrorCode, InquiryResponse } from "../../types/api";
import { audit, expect, revealAll, RESPONSIVE_WIDTHS, test } from "./fixtures";
import { fillInquiry, inquiryForm, VISITOR } from "./inquiry-page";

/**
 * The form in real browsers, with the API and Turnstile replaced. tests/e2e-inquiry
 * runs the same form against the real API and database.
 */

/** Answers the API; returns the bodies it was sent. */
async function mockApi(page: Page, status: number, body: InquiryResponse, wait?: Promise<void>) {
  const requests: Record<string, unknown>[] = [];
  await page.route("**/api/inquiry", async (route) => {
    requests.push(route.request().postDataJSON());
    await wait;
    await route.fulfill({ status, json: body });
  });
  return requests;
}

const refusal = (code: InquiryErrorCode): InquiryResponse => ({
  ok: false,
  error: { code, message: "unused" },
});

const send = (page: Page) =>
  inquiryForm(page).getByRole("button", { name: /^Send inquiry$|^Sending/ });
const failure = (page: Page) => inquiryForm(page).locator("[data-form-failure]");
const announced = (page: Page) => page.locator("#contact [role=status]");

async function openForm(page: Page) {
  await page.goto("/");
  await revealAll(page);
  await inquiryForm(page).scrollIntoViewIfNeeded();
  await expect(send(page)).toBeEnabled();
}

test("empty form: every required field says what is missing, nothing is sent", async ({ page }) => {
  const requests = await mockApi(page, 200, { ok: true });
  await openForm(page);
  await send(page).click();

  const form = inquiryForm(page);
  for (const [label, error] of [
    ["Full Name", "Please enter your full name."],
    ["Work Email", "Please enter your work email."],
    [/^What bottleneck/, "Please describe the problem you want to solve."],
    [/^I agree to TRISYS/, "Please tick this box so that we can contact you."],
  ] as const) {
    const field = form.getByLabel(label);
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(field).toHaveAccessibleDescription(error);
  }
  await expect(form.getByLabel("Full Name")).toBeFocused();
  await expect(announced(page)).toHaveText("Please check the highlighted fields and try again.");
  expect((await audit(page)).violations).toEqual([]);

  await form.getByLabel("Full Name").fill("Ada");
  await expect(form.getByLabel("Full Name")).toHaveAttribute("aria-invalid", "false");
  expect(requests).toEqual([]);
});

test("sending state, then the confirmation with the booking link", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const requests = await mockApi(page, 200, { ok: true }, held);
  await openForm(page);
  await fillInquiry(inquiryForm(page));
  await send(page).click();

  await expect(send(page)).toBeDisabled();
  await expect(send(page)).toHaveText("Sending…");
  await expect(announced(page)).toHaveText("Sending…");
  expect((await audit(page)).violations).toEqual([]);

  release();
  const confirmation = page.locator("#inquiry-confirmation");
  await expect(confirmation).toBeFocused();
  await expect(confirmation).toBeInViewport();
  await expect(confirmation).toContainText("Inquiry received.");
  await expect(confirmation.getByRole("link", { name: /^Book a call now/ })).toHaveAttribute(
    "href",
    "https://cal.example/trisys",
  );
  await expect(inquiryForm(page)).toHaveCount(0);
  await expect(announced(page)).toContainText("Inquiry received.");
  expect((await audit(page)).violations).toEqual([]);

  expect(requests).toHaveLength(1);
  expect(requests[0]).toMatchObject({ ...VISITOR, consent: true, website_url: "" });
});

test("server error: keeps the text, offers the email address, and can be retried", async ({
  page,
  expectedConsole,
}) => {
  expectedConsole.push(/status of 500/);
  const failed = await mockApi(page, 500, refusal("server_error"));
  await openForm(page);
  await fillInquiry(inquiryForm(page));
  await send(page).click();

  await expect(failure(page)).toContainText("We could not send your inquiry.");
  await expect(failure(page).getByRole("link")).toHaveAttribute(
    "href",
    "mailto:hello@trisys.solutions",
  );
  await expect(send(page)).toBeFocused();
  await expect(inquiryForm(page).getByLabel("Full Name")).toHaveValue(VISITOR.fullName);
  expect((await audit(page)).violations).toEqual([]);

  const retried = await mockApi(page, 200, { ok: true });
  await send(page).click();
  await expect(page.locator("#inquiry-confirmation")).toBeVisible();
  // The first attempt may have been stored, so the retry must carry the same key.
  expect(retried[0]?.idempotencyKey).toBe(failed[0]?.idempotencyKey);
});

test("Cloudflare unreachable: says so with the email address, sends nothing", async ({
  page,
  expectedConsole,
}) => {
  expectedConsole.push(/Failed to load resource|challenges\.cloudflare\.com/);
  const requests = await mockApi(page, 200, { ok: true });
  await page.route("https://challenges.cloudflare.com/**", (route) => route.abort());
  await openForm(page);
  await fillInquiry(inquiryForm(page));
  await send(page).click();
  await expect(failure(page)).toContainText("We could not complete the spam check.");
  await expect(failure(page).getByRole("link")).toHaveText("hello@trisys.solutions");
  expect(requests).toEqual([]);
});

test("can be completed with the keyboard alone", async ({ page }) => {
  const requests = await mockApi(page, 200, { ok: true });
  await openForm(page);
  const form = inquiryForm(page);
  await form.getByLabel("Full Name").focus();
  await page.keyboard.type(VISITOR.fullName);
  await page.keyboard.press("Tab");
  await page.keyboard.type(VISITOR.workEmail);
  await page.keyboard.press("Tab");
  await page.keyboard.type("prospect.example");
  await page.keyboard.press("Tab");
  await expect(form.getByLabel("What can we help with?")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(form.getByLabel(/^Service/)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(form.getByLabel("Estimated budget")).toBeFocused();
  await page.keyboard.type("Not sure");
  await page.keyboard.press("Tab");
  await page.keyboard.type(VISITOR.problem);
  await page.keyboard.press("Tab");
  await expect(form.getByRole("checkbox")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(form.getByRole("checkbox")).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(form.getByRole("link", { name: /^Privacy Policy/ })).toBeFocused();
  // The honeypot is skipped, so the button comes next.
  await page.keyboard.press("Tab");
  await expect(send(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#inquiry-confirmation")).toBeFocused();
  expect(requests[0]).toMatchObject({
    ...VISITOR,
    company: "prospect.example",
    inquiryType: "general",
    budgetTimeline: "unsure",
    consent: true,
  });
});

test("the label of a field focused by an error is not under the sticky header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openForm(page);
  await send(page).click();
  await expect(inquiryForm(page).getByLabel("Full Name")).toBeFocused();
  const label = inquiryForm(page).locator('label[for="inquiry-fullName"]');
  await expect.poll(async () => (await label.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(72);
});

for (const width of RESPONSIVE_WIDTHS) {
  test(`errors and confirmation fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockApi(page, 200, { ok: true });
    await openForm(page);
    const overflow = () =>
      page.locator("#contact").evaluate((section) => {
        // The card clips its overflow, so a page-level check alone would miss cut-off content.
        const card = section.querySelector(".trisys-cut-card");
        const edge = card?.getBoundingClientRect().right ?? 0;
        const clipped = [...(card?.querySelectorAll("*") ?? [])].filter(
          (element) => element.getBoundingClientRect().right > edge,
        );
        return clipped.length + Number(document.documentElement.scrollWidth > window.innerWidth);
      });
    await send(page).click();
    await expect(failure(page)).toBeVisible();
    expect(await overflow()).toBe(0);
    await fillInquiry(inquiryForm(page));
    await send(page).click();
    await expect(page.locator("#inquiry-confirmation")).toBeVisible();
    expect(await overflow()).toBe(0);
  });
}

test("loads nothing from Cloudflare until the form is near", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("cloudflare.com")) requests.push(request.url());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(requests).toEqual([]);
  await inquiryForm(page).scrollIntoViewIfNeeded();
  await expect.poll(() => requests.length).toBe(1);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("offers the email address and cannot send the form", async ({ page, expectedConsole }) => {
    // Scripts are preloaded in the HTML, and WebKit notes that nothing ran them.
    expectedConsole.push(/was preloaded using link preload but not used/);
    await page.goto("/");
    const card = page.locator("#contact .trisys-cut-card");
    // A CSS locator, because Playwright's text search skips <noscript>.
    const notice = card.locator("noscript p");
    await expect(notice).toBeVisible();
    await expect(notice).toContainText("This form needs JavaScript.");
    await expect(notice.locator("a")).toHaveAttribute("href", "mailto:hello@trisys.solutions");
    await expect(card.getByRole("button", { name: "Send inquiry" })).toBeDisabled();
  });
});
