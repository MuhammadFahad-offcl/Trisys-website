import { test as base, expect } from "@playwright/test";

/**
 * Every e2e test fails if the page logs a console error/warning or throws an
 * uncaught exception (master prompt §2A: no console errors on any page).
 */
export const test = base.extend<{ consoleProblems: string[] }>({
  consoleProblems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") {
          problems.push(`[console.${message.type()}] ${message.text()}`);
        }
      });
      page.on("pageerror", (error) => problems.push(`[pageerror] ${error.message}`));
      await use(problems);
      expect(problems, "browser console must stay clean").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
