import type { Page } from "@playwright/test";

import { expect, revealAll, test } from "./fixtures";

const WORKFLOW_INTERVAL_MS = 3200;
const TELEMETRY_INTERVAL_MS = 2800;

const step = (page: Page, n: number) =>
  page.locator("#workflow").getByRole("button", { name: new RegExp(`^0${n} `) });
const cycleToggle = (page: Page) =>
  page.locator("#workflow").getByRole("button", { name: /^Auto-Cycle/ });
const steps = (page: Page) => page.locator("#workflow ol");
const telemetry = (page: Page) => page.locator("[data-telemetry] > :not(.invisible)");

/**
 * Page clock under test control, with the workflow on screen. Auto-cycling is
 * asserted by moving the clock, so nothing depends on how fast the machine is.
 */
async function openWorkflow(page: Page) {
  await page.clock.install();
  await page.goto("/");
  await page.mouse.move(0, 0);
  await steps(page).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(cycleToggle(page)).toHaveText("Auto-Cycle: ON");
  // Wait out the reveal. Playwright scrolls the page while a click target is still
  // moving, which can push the steps off screen, where the cycle rightly holds.
  for (const block of await page.locator("#workflow [data-reveal]").all()) {
    await expect(block).toHaveCSS("transform", "none");
  }
  await page.clock.pauseAt(Date.now() + 60_000);
}

const currentStep = (page: Page) => page.locator("#workflow [aria-current=step]").innerText();

test.describe("scroll reveal", () => {
  test("hides content below the fold after hydration, reveals it on scroll", async ({ page }) => {
    await page.goto("/");
    const card = page.locator("#impact [data-reveal]").last();
    await expect(card).toHaveCSS("opacity", "0");
    await expect(page.locator("[data-section=hero] [data-reveal-state]")).toHaveCount(0);
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveCSS("opacity", "1");
    await revealAll(page);
  });

  test("a deep link shows its section", async ({ page }) => {
    await page.goto("/#impact");
    await expect(page.locator("#impact [data-reveal]").first()).toHaveCSS("opacity", "1");
  });

  test("printing shows everything, even if never scrolled to", async ({ page }) => {
    await page.goto("/");
    const card = page.locator("#impact [data-reveal]").last();
    await expect(card).toHaveCSS("opacity", "0");
    await page.emulateMedia({ media: "print" });
    await expect(card).toHaveCSS("opacity", "1");
  });
});

test.describe("without working JavaScript", () => {
  const expectStaticPage = async (page: Page) => {
    const hidden = await page
      .locator("[data-reveal]")
      .evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== "1").length);
    expect(hidden).toBe(0);
    await expect(page.locator("#impact [data-stat]")).toHaveText(["30–65%", "$150k+", "3–6 wks"]);
    await expect(cycleToggle(page)).toHaveText("Auto-Cycle: OFF");
    await expect(page.getByRole("button", { name: /(Pause|Play) animations/ })).toHaveCount(0);
  };

  test("all content is visible with JavaScript disabled", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto("/");
    await expectStaticPage(page);
    await context.close();
  });

  test("all content is visible when the scripts fail to load", async ({ browser, baseURL }) => {
    // Own context: the blocked requests are console errors, which the `page` fixture forbids.
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    await page.route("**/*.js", (route) => route.abort());
    await page.goto("/");
    await expectStaticPage(page);
    await context.close();
  });
});

test.describe("impact counters", () => {
  test("count up to the final figures when scrolled into view", async ({ page }) => {
    await page.goto("/");
    const stats = page.locator("#impact [data-stat]");
    await expect(stats).toHaveText(["0–0%", "$0k+", "0–0 wks"]);
    await revealAll(page);
    await expect(stats).toHaveText(["30–65%", "$150k+", "3–6 wks"]);
  });
});

test.describe("hero card", () => {
  test("cycles the telemetry text without changing the card's size", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1400 });
    await page.clock.install();
    await page.goto("/");
    const card = page.locator("[data-tilt-card]");
    const height = await card.evaluate((el) => el.clientHeight);
    const seen = new Set<string>();
    await expect
      .poll(async () => {
        await page.clock.runFor(TELEMETRY_INTERVAL_MS);
        seen.add(await telemetry(page).innerText());
        expect(await card.evaluate((el) => el.clientHeight)).toBe(height);
        return seen.size;
      })
      .toBe(3);
  });

  test("tilts towards the mouse and settles back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const card = page.locator("[data-tilt-card]");
    const box = await card.boundingBox();
    if (!box) throw new Error("hero card is not rendered");
    await expect
      .poll(async () => {
        await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.3);
        await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.1);
        return card.evaluate((el) => el.style.transform);
      })
      .toMatch(/^perspective\(900px\) rotateY\([12].*deg\) rotateX\([12].*deg\)$/);
    await page.mouse.move(10, 10);
    await expect.poll(() => card.evaluate((el) => el.style.transform)).toBe("");
  });
});

test.describe("ticker", () => {
  const playState = (page: Page) =>
    page.locator(".trisys-ticker-track").evaluate((el) => getComputedStyle(el).animationPlayState);

  test("pause button stops and restarts the marquee, also from the keyboard", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(0, 0);
    expect(await playState(page)).toBe("running");
    await page.getByRole("button", { name: "Pause animations" }).click();
    await page.mouse.move(0, 0);
    expect(await playState(page)).toBe("paused");
    const play = page.getByRole("button", { name: "Play animations" });
    await expect(play).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(() => playState(page)).toBe("running");
  });

  test("pauses on hover", async ({ page }) => {
    await page.goto("/");
    await page.locator("[data-section=ticker]").hover({ position: { x: 100, y: 15 } });
    await expect.poll(() => playState(page)).toBe("paused");
  });

  test("the pause button is a full 44px target that nothing covers", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Pause animations" });
    await button.scrollIntoViewIfNeeded();
    const hits = await button.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const owns = (x: number, y: number) => el.contains(document.elementFromPoint(x, y));
      return {
        width: r.width,
        height: r.height,
        top: owns(r.x + r.width / 2, r.top + 1),
        bottom: owns(r.x + r.width / 2, r.bottom - 1),
      };
    });
    expect(hits).toEqual({ width: 44, height: 44, top: true, bottom: true });
  });
});

test.describe("pause button (WCAG 2.2.2)", () => {
  /** Play states of every endless CSS animation on the page, by animation name. */
  const endlessMotion = (page: Page) =>
    page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations === Infinity)
        .map((animation) => ({
          name: animation instanceof CSSAnimation ? animation.animationName : "unknown",
          state: animation.playState,
        })),
    );
  const inState = async (page: Page, state: string) =>
    (await endlessMotion(page)).filter((animation) => animation.state === state).length;

  test("stops every endless animation, the hero included, and restarts them", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(0, 0);
    const names = new Set((await endlessMotion(page)).map(({ name }) => name));
    expect([...names].sort()).toEqual([
      "flowDash",
      "marqueeSlide",
      "nodePing",
      "packetPath1",
      "packetPath2",
      "packetPath3",
      "scanSweep",
      "statusPulse",
    ]);
    expect(await inState(page, "paused")).toBe(0);

    await page.getByRole("button", { name: "Pause animations" }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => inState(page, "running")).toBe(0);

    await page.keyboard.press("Enter");
    await expect.poll(() => inState(page, "paused")).toBe(0);
  });

  test("holds the telemetry text until motion is resumed", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.clock.install();
    await page.goto("/");
    // Cycling first, so the hold below cannot pass because nothing ever moved.
    const first = await telemetry(page).innerText();
    await expect
      .poll(async () => {
        await page.clock.runFor(TELEMETRY_INTERVAL_MS);
        return telemetry(page).innerText();
      })
      .not.toBe(first);

    await page.getByRole("button", { name: "Pause animations" }).click();
    await expect(page.getByRole("button", { name: "Play animations" })).toBeVisible();
    const held = await telemetry(page).innerText();
    for (let i = 0; i < 4; i++) {
      await page.clock.runFor(TELEMETRY_INTERVAL_MS);
      expect(await telemetry(page).innerText()).toBe(held);
    }

    await page.getByRole("button", { name: "Play animations" }).click();
    await page.clock.runFor(TELEMETRY_INTERVAL_MS);
    await expect.poll(() => telemetry(page).innerText()).not.toBe(held);
  });
});

test.describe("workflow", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("auto-cycles, and choosing a step stops it", async ({ page }) => {
    await openWorkflow(page);
    const first = await currentStep(page);
    await page.clock.runFor(WORKFLOW_INTERVAL_MS);
    await expect.poll(() => currentStep(page)).not.toBe(first);

    await step(page, 3).click();
    await expect(step(page, 3)).toHaveAttribute("aria-current", "step");
    await expect(cycleToggle(page)).toHaveText("Auto-Cycle: OFF");
    await page.clock.runFor(WORKFLOW_INTERVAL_MS * 4);
    await expect(step(page, 3)).toHaveAttribute("aria-current", "step");
  });

  test("the toggle stops and restarts the cycle", async ({ page }) => {
    await openWorkflow(page);
    await cycleToggle(page).click();
    await expect(cycleToggle(page)).toHaveAttribute("aria-pressed", "false");
    const held = await currentStep(page);
    await page.clock.runFor(WORKFLOW_INTERVAL_MS * 4);
    expect(await currentStep(page)).toBe(held);
    await cycleToggle(page).click();
    await expect(cycleToggle(page)).toHaveAttribute("aria-pressed", "true");
    await page.clock.runFor(WORKFLOW_INTERVAL_MS);
    await expect.poll(() => currentStep(page)).not.toBe(held);
  });

  test("holds while hovered and while focused (WCAG 2.2.2)", async ({ page }) => {
    await openWorkflow(page);
    await steps(page).hover();
    let held = await currentStep(page);
    await page.clock.runFor(WORKFLOW_INTERVAL_MS * 4);
    expect(await currentStep(page)).toBe(held);

    await page.mouse.move(0, 0);
    await page.clock.runFor(WORKFLOW_INTERVAL_MS);
    await expect.poll(() => currentStep(page)).not.toBe(held);

    await step(page, 2).focus();
    held = await currentStep(page);
    await page.clock.runFor(WORKFLOW_INTERVAL_MS * 4);
    expect(await currentStep(page)).toBe(held);
    await expect(cycleToggle(page)).toHaveText("Auto-Cycle: ON");
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("nothing cycles, counts, tilts or hides", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.clock.install();
    await page.goto("/");
    const card = page.locator("[data-tilt-card]");
    await card.hover({ position: { x: 20, y: 20 } });
    const before = await telemetry(page).innerText();
    await page.clock.runFor(20_000);
    expect(await telemetry(page).innerText()).toBe(before);
    expect(await card.evaluate((el) => el.style.transform)).toBe("");

    await expect(page.locator("[data-reveal-state]")).toHaveCount(0);
    const opacities = await page
      .locator("[data-reveal]")
      .evaluateAll((els) => [...new Set(els.map((el) => getComputedStyle(el).opacity))]);
    expect(opacities).toEqual(["1"]);
    await expect(page.locator("#impact [data-stat]")).toHaveText(["30–65%", "$150k+", "3–6 wks"]);

    await steps(page).scrollIntoViewIfNeeded();
    await expect(cycleToggle(page)).toHaveText("Auto-Cycle: OFF");
    await page.clock.runFor(WORKFLOW_INTERVAL_MS * 4);
    await expect(step(page, 1)).toHaveAttribute("aria-current", "step");
    await expect(page.getByRole("button", { name: /(Pause|Play) animations/ })).toHaveCount(0);
  });

  test("switching the preference on mid-visit shows everything at once", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('[data-reveal-state="pending"]').first()).toBeAttached();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("[data-reveal-state]")).toHaveCount(0);
    await expect(page.locator("#impact [data-stat]")).toHaveText(["30–65%", "$150k+", "3–6 wks"]);
    await expect(cycleToggle(page)).toHaveText("Auto-Cycle: OFF");
  });
});
