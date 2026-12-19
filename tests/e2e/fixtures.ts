import { test as base, expect } from "@playwright/test";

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

/**
 * Every e2e test fails if the page logs a console error/warning or throws an
 * uncaught exception (master prompt §2A: no console errors on any page).
 */
export const test = base.extend<{ consoleProblems: string[] }>({
  consoleProblems: [
    async ({ page, browserName }, use) => {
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
      expect(problems, "browser console must stay clean").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
