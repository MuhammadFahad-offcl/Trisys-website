import { expect, test } from "./fixtures";

/**
 * Self-hosted fonts (next/font): only the four design weights load, nothing is
 * fetched from Google, and every preloaded file is one the page actually uses.
 */
test("loads exactly the design fonts, self-hosted, and uses every preload", async ({ page }) => {
  const fontRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fontRequests.push(request.url());
  });

  await page.goto("/");
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return (
      [...document.fonts]
        .filter((face) => face.status === "loaded")
        // next/font's generated "<Family> Fallback" faces use local() system fonts
        // with metric overrides (no download); WebKit reports them as loaded.
        .filter((face) => !/ Fallback$/.test(face.family.replaceAll('"', "")))
        .map((face) => `${face.family.replaceAll('"', "")} ${face.weight}`)
        .sort()
    );
  });
  expect(loaded).toEqual([
    "Montserrat 600",
    "Montserrat 700",
    "Source Sans 3 400",
    "Source Sans 3 600",
  ]);

  const preloads = await page
    .locator('link[rel="preload"][as="font"]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
  expect(preloads.length).toBeGreaterThan(0);
  for (const href of preloads) {
    expect(fontRequests, `preloaded ${href} must be requested by the page`).toContain(href);
  }
  for (const url of fontRequests) {
    expect(new URL(url).origin, "fonts must be self-hosted").toBe(new URL(page.url()).origin);
  }
});
