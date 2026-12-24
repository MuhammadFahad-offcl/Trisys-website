import type { Page } from "@playwright/test";

import { audit, expect, RESPONSIVE_WIDTHS, test } from "./fixtures";

/** Legal pages, 404, metadata, crawler files, icons and security headers (Phase 7). */

const SITE = "https://trisys.solutions";
const PAGES = [
  {
    path: "/",
    title: "TRISYS | Booking, Quote & Follow-Up Systems for Trades & B2B",
    canonical: SITE,
  },
  { path: "/privacy", title: "Privacy Policy | TRISYS", canonical: `${SITE}/privacy` },
  { path: "/terms", title: "Terms | TRISYS", canonical: `${SITE}/terms` },
];
const MISSING = "/no-such-page";
/** The browser's own log of a page that answers 404. */
const NOT_FOUND_LOG = /404/;

const meta = (page: Page, name: string) =>
  page.locator(`meta[name="${name}"], meta[property="${name}"]`).getAttribute("content");

for (const { path, title, canonical } of PAGES) {
  test(`${path} has its own title, description, canonical and social tags`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    const description = await meta(page, "description");
    expect(description).toBeTruthy();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical);
    for (const prefix of ["og", "twitter"]) {
      expect(await meta(page, `${prefix}:title`)).toBe(title);
      expect(await meta(page, `${prefix}:description`)).toBe(description);
      expect(await meta(page, `${prefix}:image`)).toContain(`${SITE}/opengraph-image`);
    }
    expect(await meta(page, "og:url")).toBe(canonical);
    expect(await meta(page, "og:type")).toBe("website");
    expect(await meta(page, "og:site_name")).toBe("TRISYS");
    expect(await meta(page, "theme-color")).toBe("#172c45");
    expect(await meta(page, "twitter:card")).toBe("summary_large_image");
  });
}

test("the social image is a 1200×630 PNG", async ({ page, request }) => {
  await page.goto("/");
  const { pathname, search } = new URL((await meta(page, "og:image")) ?? "");
  const image = await request.get(pathname + search);
  expect(image.headers()["content-type"]).toBe("image/png");
  const body = await image.body();
  // Width and height in the PNG header.
  expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630]);
});

test("the home page describes the organization in valid JSON-LD", async ({ page }) => {
  await page.goto("/");
  const script = page.locator('script[type="application/ld+json"]');
  await expect(script).toHaveCount(1);
  expect(JSON.parse((await script.textContent()) ?? "")).toMatchObject({
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    url: SITE,
    logo: `${SITE}/icon-512.png`,
    email: "hello@trisys.solutions",
    areaServed: expect.arrayContaining(["Europe"]),
  });
});

test("sitemap.xml lists every public page and robots.txt points to it", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  const addresses = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, url]) => url,
  );
  expect(addresses).toEqual([`${SITE}/`, `${SITE}/privacy`, `${SITE}/terms`]);

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /api/");
  expect(robots).toContain("Disallow: /admin/");
  // Search engines may read everything else; AI training crawlers nothing.
  expect(robots).toMatch(/^User-Agent: \*\nAllow: \/$/m);
  expect(robots).toMatch(/^User-Agent: GPTBot\n(User-Agent: .+\n)*Disallow: \/$/m);
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test("every icon exists", async ({ page, request }) => {
  await page.goto("/");
  const links = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""));
  expect(links).toHaveLength(3);
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(manifestUrl ?? "")).json();
  expect(manifest.icons).toHaveLength(2);
  for (const href of [...links, ...manifest.icons.map((icon: { src: string }) => icon.src)]) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
    expect(response.headers()["content-type"], href).toMatch(/^image\//);
  }
});

test("pages, files and the API all carry the security headers", async ({ request }) => {
  for (const path of ["/", "/privacy", MISSING, "/robots.txt", "/api/inquiry"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toContain("default-src 'self'");
    expect(headers["content-security-policy"], path).not.toContain("plausible");
    expect(headers["strict-transport-security"], path).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"], path).toContain("camera=()");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

test("the policy blocks a script from anywhere else", async ({ page, expectedConsole }) => {
  expectedConsole.push(/blocked\.example/);
  await page.goto("/");
  const violated = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener("securitypolicyviolation", (event) =>
          resolve(event.effectiveDirective),
        );
        const script = document.createElement("script");
        script.src = "https://blocked.example/x.js";
        document.head.append(script);
      }),
  );
  expect(violated).toBe("script-src-elem");
});

test("an unknown address shows the branded 404 page", async ({ page, expectedConsole }) => {
  expectedConsole.push(NOT_FOUND_LOG);
  const response = await page.goto(MISSING);
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found | TRISYS");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator("h1")).toHaveText("We can't find that page");
  expect((await audit(page)).violations).toEqual([]);

  const main = page.getByRole("main");
  const home = main.getByRole("link", { name: "Go to the home page" });
  await expect(home).toHaveAttribute("href", "/");
  const contact = main.getByRole("link", { name: "Contact us" });
  await expect(contact).toHaveAttribute("href", "/#contact");
  await page.goto("/#contact");
  await expect(page.locator("#contact")).toBeInViewport();
});

test("the form's consent link opens the Privacy Policy in a new tab", async ({ page, context }) => {
  await page.goto("/");
  const opened = context.waitForEvent("page");
  await page
    .locator("#contact form")
    .getByRole("link", { name: /^Privacy Policy/ })
    .click();
  const policy = await opened;
  await expect(policy.locator("h1")).toHaveText("Privacy Policy");
  await policy.close();
});

for (const [path, heading] of [
  ["/privacy", "Privacy Policy"],
  ["/terms", "Terms"],
] as const) {
  test(`${path} is linked in the footer, accessible and marked as a draft`, async ({ page }) => {
    await page.goto("/");
    const legal = page.getByRole("navigation", { name: "Legal" });
    await expect(legal.getByRole("link", { name: heading })).toHaveAttribute("href", path);
    await page.goto(path);
    await expect(page.locator("h1")).toHaveText(heading);
    await expect(page.getByText(/^\[Draft\./)).toBeVisible();
    expect((await audit(page)).violations).toEqual([]);
  });
}

for (const width of RESPONSIVE_WIDTHS) {
  test(`legal and 404 pages do not overflow at ${width}px`, async ({ page, expectedConsole }) => {
    expectedConsole.push(NOT_FOUND_LOG);
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/privacy", "/terms", MISSING]) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
}

test("no cookie banner, analytics or stored data by default", async ({ page, context }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/");
  await expect(page.locator("#contact form button[type=submit]")).toBeEnabled();
  await expect(page.getByRole("region", { name: "Cookie consent" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cookie settings" })).toHaveCount(0);
  expect(requests.filter((url) => url.includes("plausible"))).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect(await context.cookies()).toEqual([]);
});
