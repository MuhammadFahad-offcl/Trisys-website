import { audit, expect, revealAll, test } from "./fixtures";

test.describe("landing page sections", () => {
  test("renders every section in design order (case studies off by default)", async ({ page }) => {
    await page.goto("/");
    const order = await page
      .locator("[data-section]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-section")));
    expect(order).toEqual([
      "hero",
      "ticker",
      "pillars",
      "workflow",
      "impact",
      "book-call",
      "contact",
    ]);
    await expect(page.locator("#outcomes")).toHaveCount(0);
    await expect(page.locator('a[href$="#outcomes"]')).toHaveCount(0);
  });

  test("every same-page link points at an element that exists", async ({ page }) => {
    await page.goto("/");
    const missing = await page.locator('a[href^="/#"], a[href^="#"]').evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .map((href) => href.slice(href.indexOf("#") + 1))
        .filter((id) => id && !document.getElementById(id)),
    );
    expect(missing).toEqual([]);
  });

  test("anchor targets land below the sticky header", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/#impact");
    const heading = page.locator("#impact-heading");
    await expect.poll(async () => (await heading.boundingBox())?.y ?? 0).toBeGreaterThan(72);
  });

  test("one dominant primary CTA above the fold (audit item 20)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const hero = page.locator("[data-section=hero]");
    const primary = hero.getByRole("link", { name: "Book a 30-minute call" });
    const secondary = hero.getByRole("link", { name: "See how it works" });
    await expect(primary).toHaveCSS("background-color", "rgb(195, 153, 60)");
    await expect(secondary).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(secondary).toHaveAttribute("href", "/#workflow");
    // Every Book a call CTA on the page leads to the form.
    const hrefs = await page
      .locator('[data-cta="book-call"]')
      .evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute("href")))]);
    expect(hrefs).toEqual(["/#contact"]);
  });

  for (const width of [390, 1440]) {
    test(`has no axe violations at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await revealAll(page);
      expect((await audit(page)).violations).toEqual([]);
    });
  }
});

test.describe("motion", () => {
  test("reduced motion stops every animation and parks packets at their path start", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const running = await page.evaluate(() =>
      [
        ".trisys-flow-line",
        ".trisys-scan-beam",
        ".trisys-piece-navy",
        ".trisys-node-ring",
        ".trisys-live-indicator",
        ".trisys-ticker-track",
        ".trisys-packet",
      ].flatMap((selector) =>
        [...document.querySelectorAll(selector)]
          .filter((el) => getComputedStyle(el).animationName !== "none")
          .map(() => selector),
      ),
    );
    expect(running).toEqual([]);
    expect(await page.locator("animateMotion, animate, animateTransform").count()).toBe(0);

    const packetTransforms = await page
      .locator("[data-packet]")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
    expect(packetTransforms).toEqual([
      "matrix(1, 0, 0, 1, 105, 180)",
      "matrix(1, 0, 0, 1, 225, 130)",
      "matrix(1, 0, 0, 1, 145, 232)",
    ]);
  });

  for (const [reducedMotion, afterClick] of [
    ["no-preference", "smooth"],
    ["reduce", "auto"],
  ] as const) {
    test(`section links scroll "${afterClick}" with motion "${reducedMotion}", all else jumps`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/");
      const html = page.locator("html");
      await expect(html).toHaveCSS("scroll-behavior", "auto");
      await page
        .locator("[data-section=hero]")
        .getByRole("link", { name: "See how it works" })
        .click();
      await expect(html).toHaveCSS("scroll-behavior", afterClick);
      await expect(page.locator("#workflow-heading")).toBeInViewport();
      await page.keyboard.press("Tab");
      await expect(html).toHaveCSS("scroll-behavior", "auto");
    });
  }

  test("animations run when motion is allowed", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const names = await page
      .locator("[data-packet], .trisys-ticker-track")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName));
    expect(names).toEqual(["packetPath1", "packetPath2", "packetPath3", "marqueeSlide"]);
  });
});

test.describe("images (audit items 10 and 11)", () => {
  test("every image has alt text, SVGs are hidden or labelled, and no image exceeds 200 KB", async ({
    page,
  }) => {
    const images: Array<{ url: string; bytes: number }> = [];
    page.on("response", async (response) => {
      if (response.request().resourceType() === "image") {
        images.push({ url: response.url(), bytes: (await response.body()).length });
      }
    });
    await page.goto("/", { waitUntil: "networkidle" });

    expect(await page.locator("img:not([alt])").count()).toBe(0);
    const unlabelledSvgs = await page.locator("svg").evaluateAll(
      (svgs) =>
        svgs.filter((svg) => {
          const hidden = svg.closest('[aria-hidden="true"]') !== null;
          const labelled = svg.getAttribute("role") === "img" && !!svg.getAttribute("aria-label");
          return !hidden && !labelled;
        }).length,
    );
    expect(unlabelledSvgs).toBe(0);
    expect(images.filter((image) => image.bytes > 200 * 1024)).toEqual([]);
  });
});
