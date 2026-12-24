import type { Page } from "@playwright/test";

import { audit, expect, RESPONSIVE_WIDTHS, revealAll, test } from "../e2e/fixtures";
import { fillInquiry, inquiryForm } from "../e2e/inquiry-page";

/** The consent banner and analytics, in the build that has both switched on. */

const banner = (page: Page) => page.getByRole("region", { name: "Cookie consent" });
const answer = (page: Page, name: "Accept" | "Reject") =>
  banner(page).getByRole("button", { name }).click();
const storedChoice = (page: Page) => page.evaluate(() => localStorage.getItem("trisys-consent"));

/** Plausible's script, reduced to recording what it is told. */
async function watchAnalytics(page: Page) {
  const loads: string[] = [];
  await page.route("https://plausible.io/**", (route) => {
    loads.push(route.request().url());
    return route.fulfill({
      contentType: "text/javascript",
      body: `(() => {
        const queued = window.plausible.q ?? [];
        window.events = [];
        window.plausible = (name) => window.events.push(name);
        queued.forEach((call) => window.plausible(...call));
      })()`,
    });
  });
  /** null while the script is not loaded. */
  const events = () =>
    page.evaluate(() => (window as unknown as { events?: string[] }).events ?? null);
  return { loads, events };
}

test("nothing loads before the visitor answers, or after Reject", async ({ page }) => {
  const { loads } = await watchAnalytics(page);
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Process" }).click();
  expect(await storedChoice(page)).toBeNull();

  await answer(page, "Reject");
  await expect(banner(page)).toHaveCount(0);
  await expect(page.getByRole("main")).toBeFocused();
  await page.goto("/terms");
  await expect(page.getByRole("button", { name: "Cookie settings" })).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  expect(await storedChoice(page)).toBe("denied");
  expect(loads).toEqual([]);
});

test("after Accept, analytics loads and counts booking clicks and inquiries", async ({ page }) => {
  const { loads, events } = await watchAnalytics(page);
  await page.route("**/api/inquiry", (route) => route.fulfill({ json: { ok: true } }));
  await page.goto("/");
  await answer(page, "Accept");
  await expect.poll(events).toEqual([]);
  expect(loads).toEqual(["https://plausible.io/js/pa-e2e.js"]);

  await page.getByRole("banner").getByRole("link", { name: "Book a call" }).click();
  await expect(page).toHaveURL(/#contact$/);
  expect(await events()).toEqual(["Book a call"]);

  const form = inquiryForm(page);
  await fillInquiry(form);
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator("#inquiry-confirmation")).toBeVisible();
  expect(await events()).toEqual(["Book a call", "Inquiry submitted"]);

  // The answer holds on the next page.
  await page.goto("/privacy");
  await expect.poll(events).toEqual([]);
  await expect(banner(page)).toHaveCount(0);
});

test("consent can be withdrawn from the footer, which stops analytics", async ({
  page,
  browserName,
  expectedConsole,
}) => {
  // Not our code: Playwright's trace recorder reads every element's scroll position, and after
  // the reload below it can do so before the styles have loaded. Firefox names the script that
  // forced the layout: "debugger eval code" is Playwright's, ours would be a /_next/ address.
  if (browserName === "firefox") {
    expectedConsole.push(
      /^\[console\.warning\] \[JavaScript Warning: "Layout was forced before the page was fully loaded\. If stylesheets are not yet loaded this may cause a flash of unstyled content\." \{file: "debugger eval code" line: \d+\}\]$/,
    );
  }
  const { loads, events } = await watchAnalytics(page);
  await page.goto("/privacy");
  await answer(page, "Accept");
  await expect.poll(events).toEqual([]);

  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(banner(page)).toBeFocused();
  const reloaded = page.waitForEvent("load");
  await answer(page, "Reject");
  await reloaded;
  expect(await storedChoice(page)).toBe("denied");
  expect(await events()).toBeNull();
  expect(loads).toHaveLength(1);
});

test("the banner works with the keyboard alone", async ({ page, browserName }) => {
  // Safari leaves buttons and links out of the Tab order by default; Option+Tab includes them.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
  await page.goto("/terms");
  await expect(banner(page)).toBeVisible();
  for (const name of ["Skip to content", "Privacy Policy", "Reject"]) {
    await page.keyboard.press(tab);
    await expect(page.locator(":focus")).toHaveText(name);
  }
  await page.keyboard.press("Enter");
  await expect(banner(page)).toHaveCount(0);
});

for (const width of RESPONSIVE_WIDTHS) {
  test(`banner at ${width}px: no overflow, equal buttons, and room for it below the page`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/privacy");
    await expect(banner(page)).toBeVisible();
    const [reject, accept] = await Promise.all(
      ["Reject", "Accept"].map((name) => banner(page).getByRole("button", { name }).boundingBox()),
    );
    expect(accept?.width).toBeCloseTo(reject?.width ?? 0, 0);
    expect(accept?.height).toBeGreaterThanOrEqual(44);
    const { overflow, reserved } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      reserved: parseFloat(getComputedStyle(document.body).paddingBottom),
    }));
    expect(overflow).toBeLessThanOrEqual(0);
    expect((await banner(page).boundingBox())?.height).toBeLessThanOrEqual(reserved);
  });
}

test("the banner takes the place of the phone contact bar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const bar = page.locator("[data-mobile-contact-bar]");
  await expect(banner(page)).toBeVisible();
  await expect(bar).toBeHidden();
  await answer(page, "Reject");
  await expect(bar).toBeVisible();
});

test("has no axe violations with the banner open", async ({ page }) => {
  await page.goto("/");
  await revealAll(page);
  await expect(banner(page)).toBeVisible();
  expect((await audit(page)).violations).toEqual([]);
});

test("the Privacy Policy describes the optional services in use", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("main")).toContainText("Plausible Analytics");
  await expect(page.getByRole("main")).toContainText("trisys-consent");
});
