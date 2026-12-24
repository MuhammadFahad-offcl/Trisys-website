import type { Page } from "@playwright/test";

import { audit, expect, test } from "./fixtures";

/** The /learn concept: a phone-sized app with sample content. */

const TABS = ["Home", "Tools", "Chat", "Library", "Account"] as const;

test.use({ viewport: { width: 375, height: 760 } });

const openTab = async (page: Page, name: (typeof TABS)[number]) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
  // The new tab's own heading: the old tab stays until the new one has loaded.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    name === "Home" ? /^Hello/ : name,
  );
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running"),
  );
};

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Buttons, links and fields that are smaller than 44 px in either direction. */
const smallTargets = (page: Page) =>
  page.locator("button:visible, a:visible, input:visible, select:visible").evaluateAll((all) =>
    all
      .filter((el) => !el.matches(".skip-link, .sr-only"))
      // A field counts together with the box around it.
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.height < 43.5 || box.width < 43.5)
      .map(({ el, box }) => `${el.outerHTML.slice(0, 80)} ${box.width}×${box.height}`),
  );

test("every tab fits, has large targets and passes axe", async ({ page }) => {
  await page.goto("/learn");
  await expect(page.locator(".site-header")).toHaveCount(0);
  for (const tab of TABS) {
    await openTab(page, tab);
    expect(await smallTargets(page), tab).toEqual([]);
    expect((await audit(page)).violations, tab).toEqual([]);
    for (const width of [320, 375, 430, 1280]) {
      await page.setViewportSize({ width, height: 760 });
      expect(await overflow(page), `${tab} at ${width}px`).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 375, height: 760 });
  }
});

test("a tool goes from idea to saved work, and Back returns to the last tab", async ({ page }) => {
  await page.goto("/learn#tools");
  await page.getByRole("button", { name: "Assessment" }).click();
  await page.getByRole("button", { name: /^Rubric & Quiz/ }).click();
  const sheet = page.getByRole("dialog", { name: "Rubric & Quiz" });
  await expect(sheet.getByRole("button", { name: "Create quiz" })).toBeDisabled();
  expect((await audit(page)).violations).toEqual([]);

  await sheet.getByRole("button", { name: "Speak instead of typing (demo)" }).click();
  await expect(sheet.getByLabel("What do you need?")).toHaveValue(
    "Quiz on photosynthesis for Grade 7",
  );
  await sheet.getByLabel("What do you need?").fill("Quiz on volcanoes for Grade 6");
  await sheet.getByRole("button", { name: "Create quiz" }).click();
  await expect(sheet.getByRole("article")).toContainText("Five questions on volcanoes for Grade 6");
  await sheet.getByRole("button", { name: /^Translate/ }).click();
  await expect(sheet.getByRole("article")).toContainText("Cinco preguntas");
  await expect(sheet.getByRole("button", { name: "Save to Library" })).toBeEnabled();
  expect((await audit(page)).violations).toEqual([]);
  expect(await smallTargets(page)).toEqual([]);

  const download = page.waitForEvent("download");
  await sheet.getByRole("button", { name: "Export" }).click();
  expect((await download).suggestedFilename()).toBe("quiz-volcanoes.txt");

  await sheet.getByRole("button", { name: "Save to Library" }).click();
  await sheet.getByRole("button", { name: "View in Library" }).click();
  await expect(page.getByRole("button", { name: /^Quiz: volcanoes/ })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tools");
});

test("the chat answers, and its input stays above the tab bar", async ({ page }) => {
  await page.goto("/learn#chat");
  await page.getByRole("button", { name: "Lesson plan on ecosystems for Grade 7" }).click();
  await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
  const input = await page.getByRole("textbox", { name: "Your message" }).boundingBox();
  const tabs = await page.getByRole("navigation", { name: "Main" }).boundingBox();
  expect(input!.y + input!.height).toBeLessThanOrEqual(tabs!.y);
  // At the end of the page, the reply's own buttons are clear of the input.
  await page.evaluate(() => window.scrollTo({ top: 99_999, behavior: "instant" }));
  const save = await page.getByRole("button", { name: "Save" }).boundingBox();
  expect(save!.y + save!.height).toBeLessThanOrEqual(input!.y);
  expect((await audit(page)).violations).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("Escape closes a sheet and returns focus", async ({ page }) => {
  await page.goto("/learn#library");
  const item = page.getByRole("button", { name: /^Lesson plan: ecosystems/ });
  await item.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(item).toBeFocused();
});

test("the landing page fits, passes axe and leads to the app", async ({ page }) => {
  await page.goto("/learn/landing");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  for (const width of [320, 375, 430, 1280]) {
    await page.setViewportSize({ width, height: 760 });
    expect(await overflow(page), `${width}px`).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 375, height: 760 });
  expect(await smallTargets(page)).toEqual([]);
  expect((await audit(page)).violations).toEqual([]);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Pricing" }).click();
  await expect(page.locator("#pricing")).toBeInViewport();
  await page.getByRole("link", { name: "Start 21-Day Free Trial" }).last().click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
});
