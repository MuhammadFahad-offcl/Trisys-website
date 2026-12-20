import { audit, expect, test } from "./fixtures";

/** Error pages (app/error.tsx, app/global-error.tsx), reached by breaking a browser API the page needs. */

const SECRET = "internal detail";

test.describe("when the browser runs into an error", () => {
  // The browser's log of the error that the test causes; Firefox prints only "Error". Its layout
  // warning is about Playwright's own script ("debugger eval code"), not about the page.
  test.use({ expectedConsole: [/internal detail|%o|\] Error$|Layout was forced.*debugger eval/] });

  test("in a section, the page is replaced but header and footer stay", async ({ page }) => {
    await page.addInitScript((message) => {
      window.matchMedia = () => {
        throw new Error(message);
      };
    }, SECRET);
    await page.goto("/");

    await expect(page.getByRole("main").getByRole("alert")).toContainText("Something went wrong");
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(SECRET);
    expect((await audit(page)).violations).toEqual([]);
  });

  test("in the layout, the whole page is replaced and styled", async ({ page }) => {
    await page.addInitScript((message) => {
      Object.defineProperty(window, "scrollY", {
        get() {
          throw new Error(message);
        },
      });
    }, SECRET);
    await page.goto("/privacy");

    await expect(page.getByRole("main").getByRole("alert")).toContainText("Something went wrong");
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page).toHaveTitle("Something went wrong | TRISYS");
    await expect(page.getByRole("button", { name: "Try again" })).toHaveCSS(
      "background-color",
      "rgb(195, 153, 60)",
    );
    await expect(page.locator("body")).not.toContainText(SECRET);
    expect((await audit(page)).violations).toEqual([]);

    await page.getByRole("link", { name: "Go to the home page" }).click();
    await expect(page).toHaveURL("/");
  });
});
