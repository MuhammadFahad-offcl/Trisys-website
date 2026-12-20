import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

/** Audit item 14: these widths must never scroll horizontally. */
export const RESPONSIVE_WIDTHS = [320, 375, 390, 768, 1024, 1440] as const;

/** Call `revealAll` first: axe skips the contrast check on content that is still transparent. */
export const audit = (page: Page) => new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();

/** Scrolls through the page like a reader until every scroll-reveal has finished. */
export async function revealAll(page: Page): Promise<void> {
  // Hydration decides what starts hidden, so wait for it before scrolling.
  await expect(page.locator("[data-reveal-state]").first()).toBeAttached();
  await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const items = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
    for (const item of items.filter((el) => el.offsetParent !== null)) {
      item.scrollIntoView({ block: "center", behavior: "instant" });
      // Two frames: one to lay out the new position, one for the observer to report it.
      await frame();
      await frame();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await expect
    .poll(() =>
      page
        .locator("[data-reveal]:visible")
        .evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== "1").length),
    )
    .toBe(0);
}

/**
 * Known browser heuristics that are not application problems. Keep this list
 * tiny, exact and justified; anything else in the console fails the test.
 */
const IGNORED_CONSOLE: ReadonlyArray<{
  browser: string;
  type: string;
  pattern: RegExp;
  why: string;
}> = [
  {
    browser: "firefox",
    type: "warning",
    // Matches only our own self-hosted font files.
    pattern:
      /^\[JavaScript Warning: "The resource at “http:\/\/localhost:\d+\/_next\/static\/media\/[\w.-]+\.woff2” preloaded with link preload was not used within a few seconds\./,
    why:
      "Firefox timing heuristic: under parallel test load it can render later than ~3 s after load. " +
      "fonts.spec.ts proves the preloaded files are exactly the fonts the page uses.",
  },
];

/** Cloudflare's script, reduced to a check that passes at once. */
const TURNSTILE_STUB = `window.turnstile = {
  render: (_element, options) => {
    window.turnstile.reset = () => setTimeout(() => options.callback("stub-token"));
    window.turnstile.reset();
    return "stub";
  },
  remove: () => {},
};`;

interface Fixtures {
  /** "stub" keeps Cloudflare out of every test that is not about it. */
  turnstile: "stub" | "real";
  /** Messages a test provokes on purpose, e.g. the browser's own log of a failed request. */
  expectedConsole: RegExp[];
  consoleProblems: string[];
}

/**
 * Every e2e test fails if the page logs a console error/warning or throws an
 * uncaught exception (master prompt §2A: no console errors on any page).
 */
export const test = base.extend<Fixtures>({
  turnstile: ["stub", { option: true }],
  page: async ({ page, turnstile }, provide) => {
    if (turnstile === "stub") {
      await page.route("https://challenges.cloudflare.com/**", (route) =>
        route.fulfill({ contentType: "text/javascript", body: TURNSTILE_STUB }),
      );
    }
    await provide(page);
  },
  expectedConsole: async ({}, provide) => provide([]),
  consoleProblems: [
    async ({ page, browserName, expectedConsole }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        const type = message.type();
        if (type !== "error" && type !== "warning") return;
        const text = message.text();
        const ignored = IGNORED_CONSOLE.some(
          (rule) => rule.browser === browserName && rule.type === type && rule.pattern.test(text),
        );
        if (!ignored) problems.push(`[console.${type}] ${text}`);
      });
      page.on("pageerror", (error) => problems.push(`[pageerror] ${error.message}`));
      await use(problems);
      const unexpected = problems.filter(
        (problem) => !expectedConsole.some((pattern) => pattern.test(problem)),
      );
      expect(unexpected, "browser console must stay clean").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
