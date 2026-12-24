import type { Page } from "@playwright/test";

import { audit, expect, RESPONSIVE_WIDTHS, revealAll, test } from "./fixtures";

test.describe("responsive layout", () => {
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
});

test.describe("header at 1440px (desktop)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the full nav and Book a call, hides the menu toggle", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header).toHaveCSS("height", "72px");
    await expect(header).toHaveCSS("position", "sticky");
    await expect(header.getByRole("navigation", { name: "Primary" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Book a call" })).toBeVisible();
    await expect(header.getByRole("button", { name: "Toggle navigation menu" })).toBeHidden();
  });

  test("grows the gold underline on keyboard focus", async ({ page }) => {
    await page.goto("/");
    const link = page.getByRole("navigation", { name: "Primary" }).getByRole("link").first();
    const underline = () => link.evaluate((el) => getComputedStyle(el, "::after").width);
    expect(await underline()).toBe("0px");
    // Reach the link with real Tab presses (skip link → logo → first nav link) rather
    // than focus(), so :focus-visible doesn't depend on a browser heuristic.
    for (let presses = 0; presses < 5; presses += 1) {
      await page.keyboard.press("Tab");
      if (await link.evaluate((el) => el === document.activeElement)) break;
    }
    await expect(link).toBeFocused();
    await expect.poll(underline).not.toBe("0px");
  });

  test("stays pinned to the top and gains a shadow after scrolling; progress bar fills", async ({
    page,
  }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header).toHaveCSS("box-shadow", "none");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => header.evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
    await expect(header).not.toHaveCSS("box-shadow", "none");
    const bar = page.getByTestId("scroll-progress-bar");
    await expect.poll(() => bar.evaluate((el) => el.style.transform)).toBe("scaleX(1)");
  });

  test("has no axe violations", async ({ page }) => {
    await page.goto("/");
    await revealAll(page);
    expect((await audit(page)).violations).toEqual([]);
  });
});

test.describe("header at 768px (tablet)", () => {
  test.use({ viewport: { width: 768, height: 1024 } });

  test("shows the desktop nav from the md breakpoint", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Toggle navigation menu" })).toBeHidden();
    await expect(page.getByRole("banner").getByRole("link", { name: "Book a call" })).toBeVisible();
  });

  test("has no axe violations", async ({ page }) => {
    await page.goto("/");
    await revealAll(page);
    expect((await audit(page)).violations).toEqual([]);
  });
});

test.describe("header at 390px (mobile)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("hides the desktop nav and header CTA, shows a 44px menu toggle", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
    // Regression: `hidden` on the button lost to its own `inline-flex` (overflowed at 320px).
    await expect(page.getByRole("banner").getByRole("link", { name: "Book a call" })).toBeHidden();
    const toggle = page.getByRole("button", { name: "Toggle navigation menu" });
    await expect(toggle).toBeVisible();
    const box = await toggle.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test("drawer opens, traps nothing, closes on Esc and returns focus", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Toggle navigation menu" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const drawer = page.getByRole("navigation", { name: "Mobile" });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "How We Help" })).toBeFocused();
    // 3 nav links (Examples is hidden by default) + Book a call.
    await expect(drawer.getByRole("link")).toHaveCount(4);
    for (const link of await drawer.getByRole("link").all()) {
      const box = await link.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("drawer can be operated with the keyboard alone", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Toggle navigation menu" });
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Process" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();
    await expect(page).toHaveURL(/#workflow$/);
  });

  test("drawer closes on a link tap and on a tap outside", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Toggle navigation menu" });
    const drawer = page.getByRole("navigation", { name: "Mobile" });
    await toggle.click();
    await drawer.getByRole("link", { name: "Results" }).click();
    await expect(drawer).toBeHidden();
    await toggle.click();
    await expect(drawer).toBeVisible();
    await page.mouse.click(200, 700);
    await expect(drawer).toBeHidden();
  });

  test("has no axe violations with the drawer closed and open", async ({ page }) => {
    await page.goto("/");
    await revealAll(page);
    expect((await audit(page)).violations).toEqual([]);
    await page.getByRole("button", { name: "Toggle navigation menu" }).click();
    expect((await audit(page)).violations).toEqual([]);
  });
});

test.describe("footer tap targets (owner decision: 44px below md, 24px from md)", () => {
  const footerLinkHeights = async (page: Page) =>
    page
      .getByRole("contentinfo")
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height));

  test("every footer link is at least 44px tall at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const heights = await footerLinkHeights(page);
    expect(heights.length).toBeGreaterThan(10);
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
  });

  test("footer text links are 24–43px tall at 1440px (design spacing kept)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    // The first footer link is the logo; the rest are text links.
    const [, ...textLinks] = await footerLinkHeights(page);
    for (const height of textLinks) {
      expect(height).toBeGreaterThanOrEqual(24);
      expect(height).toBeLessThan(44);
    }
  });
});

test.describe("contact bar on phones", () => {
  const bar = (page: Page) => page.getByRole("navigation", { name: "Quick contact" });

  for (const width of [320, 390, 767]) {
    test(`stays at the bottom of a ${width}px screen with 44px buttons`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      for (const link of await bar(page).getByRole("link").all()) {
        const box = await link.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(44);
        expect(await link.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      }
      await page.evaluate(() =>
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }),
      );
      const { top, bottom } = await bar(page).evaluate((el) => {
        const { top, bottom } = el.getBoundingClientRect();
        return { top, bottom };
      });
      expect(bottom).toBe(800);
      // The end of the footer stays readable above the bar.
      const legal = page.getByRole("navigation", { name: "Legal" });
      await expect
        .poll(() => legal.evaluate((el) => el.getBoundingClientRect().bottom))
        .toBeLessThanOrEqual(top);
    });
  }

  test("is left out from 768px", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto("/");
    await expect(page.locator("[data-mobile-contact-bar]")).toBeHidden();
  });

  test("both buttons lead to the form, also from another page", async ({
    page,
    expectedConsole,
  }) => {
    // Firefox warning about Playwright's own script, see consent.spec.ts.
    expectedConsole.push(/Layout was forced before.+debugger eval code/);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const name of ["Call / WhatsApp", "Book a Call"]) {
      await page.goto("/privacy");
      await bar(page).getByRole("link", { name }).click();
      await expect(page).toHaveURL(/\/#contact$/);
      await expect(page.locator("#contact-heading")).toBeInViewport();
    }
  });

  test("does not cover a focused form field (WCAG 2.4.11)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 640 });
    await page.goto("/");
    const fields = page.locator("#contact form").locator("input:visible, select, textarea");
    await expect(page.locator("#contact form button[type=submit]")).toBeEnabled();
    // Start in the middle of the screen, so that every scroll measured below is caused by Tab.
    await fields.first().evaluate((el) => el.scrollIntoView({ block: "center" }));
    await fields.first().click();
    const count = await fields.count();
    for (let i = 0; i < count; i += 1) {
      // Polled, because browsers can scroll a moment after focus moves. For the tall message box, browsers
      // only bring the line being typed into view, so its first 44px count.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const bar = document.querySelector("[data-mobile-contact-bar]");
            const { top = Infinity, height = 0 } =
              document.activeElement?.getBoundingClientRect() ?? {};
            return top + Math.min(height, 44) <= (bar?.getBoundingClientRect().top ?? 0);
          }),
        )
        .toBe(true);
      // A person's pace. WebKit skips the scroll to a field when Tab comes within milliseconds.
      await page.waitForTimeout(200);
      await page.keyboard.press("Tab");
    }
  });
});

test.describe("phone layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("hero buttons are full width and the figures stack", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator("[data-section=hero]");
    const [book, how] = await Promise.all(
      ["Book a 30-minute call", "See how it works"].map((name) =>
        hero.getByRole("link", { name }).boundingBox(),
      ),
    );
    expect(book?.width).toBeGreaterThan(340);
    expect(how?.width).toBe(book?.width);
    expect(book?.height).toBeGreaterThanOrEqual(44);
    const tops = await hero
      .locator("dl > div")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(3);
  });

  test("the logo's second line appears from 1024px", async ({ page }) => {
    await page.goto("/");
    const tagline = page.getByRole("banner").getByText("Systems & Innovation");
    await expect(tagline).toBeHidden();
    await page.setViewportSize({ width: 1024, height: 800 });
    await expect(tagline).toBeVisible();
  });
});

test.describe("page structure", () => {
  test("skip link is the first tab stop and moves focus to main", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("has one h1 and no skipped heading levels", async ({ page }) => {
    await page.goto("/");
    const levels = await page
      .locator("h1, h2, h3, h4, h5, h6")
      .evaluateAll((els) => els.map((el) => Number(el.tagName.slice(1))));
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    levels.reduce((previous, level) => {
      expect(level - previous, `heading order ${levels.join(",")}`).toBeLessThanOrEqual(1);
      return level;
    }, 0);
  });

  test("footer email uses the trisys.solutions domain", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name: "hello@trisys.solutions" }),
    ).toHaveAttribute("href", "mailto:hello@trisys.solutions");
    expect(await page.content()).not.toContain("trisys-systems.com");
  });
});
