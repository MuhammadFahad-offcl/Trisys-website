import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "./fixtures";

test.describe("home page smoke", () => {
  test("responds with HTTP 200 and renders one h1", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page).toHaveTitle("TRISYS — Systems & Innovation");
  });

  test("applies the design tokens to the heading", async ({ page }) => {
    await page.goto("/");
    const heading = page.locator("h1");
    // deep-navy #172C45
    await expect(heading).toHaveCSS("color", "rgb(23, 44, 69)");
    await expect(heading).toHaveCSS("font-weight", "700");
    const family = await heading.evaluate((el) => getComputedStyle(el).fontFamily);
    expect(family).toMatch(/Montserrat/);
  });

  test("has no axe accessibility violations", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
