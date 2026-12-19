// Visual fidelity check (master prompt Phase 3): screenshots design_final.html
// and the production build section by section at 1440px and 390px, and writes
// design / build / side-by-side images to test-results/fidelity/.
//
// Usage (case studies are hidden by default, so build with the flag on):
//   FEATURE_CASE_STUDIES=true npm run build && npm run fidelity
// The design file loads Tailwind and fonts from CDNs, so this needs internet.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const OUT = "test-results/fidelity";
const PORT = Number(process.env.FIDELITY_PORT ?? 3400);
const BUILD_URL = `http://localhost:${PORT}/`;
const DESIGN_URL = pathToFileURL(resolve("design/design_final.html")).href;
const WIDTHS = [1440, 390];

/** [name, design selector, build selector] */
const SECTIONS = [
  ["header", "#site-header", "header.site-header"],
  ["hero", "main > section:first-of-type", "[data-section=hero]"],
  ["ticker", '[aria-label="Core capabilities stream"]', "[data-section=ticker]"],
  ["pillars", "#pillars", "#pillars"],
  ["workflow", "#workflow", "#workflow"],
  ["case-studies", "#outcomes", "#outcomes"],
  ["impact", "#impact", "#impact"],
  ["cta-band", "#book-call", "#book-call"],
  ["contact", "#contact", "#contact"],
  ["footer", "footer#about", "footer.bg-deep-navy"],
];

async function waitForServer(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server at ${url} did not start`);
}

async function open(browser, url, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const dataUrl = (path) => `data:image/png;base64,${readFileSync(path).toString("base64")}`;

mkdirSync(OUT, { recursive: true });
const server = spawn(`npx next start -p ${PORT}`, { shell: true, stdio: "ignore" });
const browser = await chromium.launch();
const missing = [];
try {
  await waitForServer(BUILD_URL);
  for (const width of WIDTHS) {
    const design = await open(browser, DESIGN_URL, width);
    const build = await open(browser, BUILD_URL, width);
    for (const [name, designSel, buildSel] of SECTIONS) {
      const base = `${OUT}/${name}-${width}`;
      const d = design.locator(designSel).first();
      const b = build.locator(buildSel).first();
      if ((await d.count()) === 0 || (await b.count()) === 0) {
        missing.push(`${name}@${width}`);
        continue;
      }
      await d.screenshot({ path: `${base}-design.png` });
      await b.screenshot({ path: `${base}-build.png` });

      const compare = await browser.newPage({ viewport: { width: width * 2 + 48, height: 400 } });
      await compare.setContent(`<!doctype html><body style="margin:0;font:600 14px system-ui;background:#fff">
        <div style="display:flex;gap:16px;padding:16px;align-items:flex-start">
          <figure style="margin:0"><figcaption>Design · ${name} · ${width}px</figcaption><img src="${dataUrl(`${base}-design.png`)}"></figure>
          <figure style="margin:0"><figcaption>Build · ${name} · ${width}px</figcaption><img src="${dataUrl(`${base}-build.png`)}"></figure>
        </div></body>`);
      await compare.screenshot({ path: `${base}-compare.png`, fullPage: true });
      await compare.close();
    }
    await design.screenshot({ path: `${OUT}/full-${width}-design.png`, fullPage: true });
    await build.screenshot({ path: `${OUT}/full-${width}-build.png`, fullPage: true });
    await design.close();
    await build.close();
  }
} finally {
  await browser.close();
  server.kill();
  if (process.platform === "win32" && server.pid) {
    spawn("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" });
  }
}

console.log(`Fidelity screenshots written to ${OUT}/`);
if (missing.length) {
  console.error(`Sections missing in design or build: ${missing.join(", ")}`);
  process.exit(1);
}
