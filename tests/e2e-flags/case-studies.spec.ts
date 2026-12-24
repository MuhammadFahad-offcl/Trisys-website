import type { Page } from "@playwright/test";

import { audit, expect, RESPONSIVE_WIDTHS, revealAll, test } from "../e2e/fixtures";

/**
 * Runs against the build with every optional feature on (production ships with them off).
 * Use `npm run test:e2e:flags`; see docs/ARCHITECTURE.md.
 */

// A visitor who has answered the consent banner, which consent.spec.ts tests.
test.beforeEach(({ page }) =>
  page.addInitScript(() => localStorage.setItem("trisys-consent", "denied")),
);

const group = (page: Page) => page.getByRole("group", { name: "Filter example projects" });
const filterButton = (page: Page, name: string) => group(page).getByRole("button", { name });
const visiblePillars = (page: Page) =>
  page
    .locator("#outcomes li[data-pillar]:visible")
    .evaluateAll((items) => items.map((item) => item.getAttribute("data-pillar")));

test("the section and every link to it are present", async ({ page }) => {
  await page.goto("/");
  const order = await page
    .locator("[data-section]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("data-section")));
  expect(order).toEqual([
    "hero",
    "ticker",
    "pillars",
    "workflow",
    "outcomes",
    "impact",
    "book-call",
    "contact",
  ]);
  // Primary nav and footer (the mobile drawer is closed, but still in the HTML).
  await expect(page.locator('a[href="/#outcomes"]')).toHaveCount(3);
  await page.getByRole("banner").getByRole("link", { name: "Examples" }).click();
  await expect(page).toHaveURL(/#outcomes$/);
  await expect(page.locator("#outcomes-heading")).toBeInViewport();
});

test("filters the cards by pillar and announces the result", async ({ page }) => {
  await page.goto("/");
  await revealAll(page);
  expect(await visiblePillars(page)).toEqual(["Systems", "Innovation", "Delivery"]);
  const status = page.locator("#outcomes").getByRole("status");
  await expect(status).toBeEmpty();

  for (const pillar of ["Systems", "Innovation", "Delivery"]) {
    await filterButton(page, pillar).click();
    await expect(filterButton(page, pillar)).toHaveAttribute("aria-pressed", "true");
    await expect(group(page).locator('[aria-pressed="true"]')).toHaveCount(1);
    expect(await visiblePillars(page)).toEqual([pillar]);
    await expect(status).toHaveText("Showing 1 example");
  }

  await filterButton(page, "All").click();
  expect(await visiblePillars(page)).toEqual(["Systems", "Innovation", "Delivery"]);
  await expect(status).toHaveText("Showing 3 examples");
});

test("the filter works with the keyboard and keeps focus", async ({ page, browserName }) => {
  await page.goto("/");
  const all = filterButton(page, "All");
  await all.focus();
  // Safari leaves buttons out of the Tab order by default; Option+Tab includes them.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  const systems = filterButton(page, "Systems");
  await expect(systems).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(systems).toHaveAttribute("aria-pressed", "true");
  await expect(systems).toBeFocused();
  expect(await visiblePillars(page)).toEqual(["Systems"]);
});

test("cards filtered before scrolling to them still become visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await filterButton(page, "Delivery").click();
  const card = page.locator('#outcomes li[data-pillar="Delivery"] article');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveCSS("opacity", "1");
  await filterButton(page, "All").click();
  await revealAll(page);
  expect(await visiblePillars(page)).toHaveLength(3);
});

test("cards are labelled as examples and lead to the form", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#outcomes");
  await expect(section.getByText("Example", { exact: true })).toHaveCount(3);
  const links = section.getByRole("link", { name: "Get this for my business" });
  await expect(links).toHaveCount(3);
  await links.first().click();
  await expect(page).toHaveURL(/#contact$/);
  await expect(page.locator("#contact-heading")).toBeInViewport();
});

for (const [width, columns] of [
  [390, 1],
  [768, 1],
  [1024, 3],
] as const) {
  test(`cards are in ${columns} column(s) at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const lefts = await page
      .locator("#outcomes li[data-pillar]")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(columns);
  });
}

test("with TRISYS_PHONE: WhatsApp from the contact bar, tap-to-call in the contact section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page
      .getByRole("navigation", { name: "Quick contact" })
      .getByRole("link", { name: /^Call \/ WhatsApp/ }),
  ).toHaveAttribute("href", "https://wa.me/442079460000");
  const call = page.locator("#contact").getByRole("link", { name: "+44 20 7946 0000" });
  await expect(call).toHaveAttribute("href", "tel:+442079460000");
  expect((await call.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

for (const width of RESPONSIVE_WIDTHS) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

for (const width of [390, 1440]) {
  test(`has no axe violations at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await revealAll(page);
    expect((await audit(page)).violations).toEqual([]);
  });

  test(`has no axe violations at ${width}px with a filter applied`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await revealAll(page);
    await filterButton(page, "Innovation").click();
    await expect(filterButton(page, "Innovation")).toHaveCSS("background-color", "rgb(23, 44, 69)");
    expect((await audit(page)).violations).toEqual([]);
  });
}
