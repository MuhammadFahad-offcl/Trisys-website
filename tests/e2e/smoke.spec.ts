import { audit, expect, revealAll, test } from "./fixtures";

test.describe("home page smoke", () => {
  test("responds with HTTP 200 and renders one h1", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page).toHaveTitle("TRISYS | Booking, Quote & Follow-Up Systems for Trades & B2B");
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
    await revealAll(page);
    expect((await audit(page)).violations).toEqual([]);
  });
});
