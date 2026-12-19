// First-load JavaScript budget (ARD §8.1, revised 19 Dec 2026; see docs/ARCHITECTURE.md).
//
// For every prerendered page in .next/server/app, sums the gzipped size of the
// scripts a modern browser downloads on first load. `noModule` scripts (Next's
// legacy polyfill) are skipped because modern browsers never fetch them.
// Exits 1 if any page is over budget. Run after `npm run build`.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";

/** Measured framework baseline (React + Next.js + Turbopack runtimes), gzipped. */
export const FRAMEWORK_BASELINE_KB = 134;
/** Allowance for our own code and libraries on top of the baseline. */
export const OWN_CODE_ALLOWANCE_KB = 25;
export const BUDGET_KB = FRAMEWORK_BASELINE_KB + OWN_CODE_ALLOWANCE_KB;

const APP_DIR = ".next/server/app";
const STATIC_ROOT = ".next";

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return entry.endsWith(".html") ? [path] : [];
  });
}

function firstLoadScripts(html) {
  const scripts = new Set();
  for (const [tag] of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)) {
    if (/\bnoModule\b/i.test(tag)) continue;
    const src = /\bsrc="([^"]+)"/.exec(tag)?.[1];
    if (src?.startsWith("/_next/")) scripts.add(src);
  }
  return [...scripts];
}

if (!existsSync(APP_DIR)) {
  console.error("No production build found. Run `npm run build` first.");
  process.exit(1);
}

const cache = new Map();
const gzippedBytes = (src) => {
  if (!cache.has(src)) {
    const file = join(STATIC_ROOT, src.replace(/^\/_next\//, ""));
    cache.set(src, gzipSync(readFileSync(file), { level: 9 }).length);
  }
  return cache.get(src);
};

let failed = false;
const pages = htmlFiles(APP_DIR);
if (pages.length === 0) {
  console.error(`No prerendered pages found in ${APP_DIR}.`);
  process.exit(1);
}

console.log(
  `First-load JS budget: ${BUDGET_KB} KB gzipped (baseline ${FRAMEWORK_BASELINE_KB} + ${OWN_CODE_ALLOWANCE_KB})`,
);
for (const page of pages) {
  const scripts = firstLoadScripts(readFileSync(page, "utf8"));
  const totalKb = scripts.reduce((sum, src) => sum + gzippedBytes(src), 0) / 1024;
  const ok = totalKb <= BUDGET_KB;
  failed ||= !ok;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${relative(APP_DIR, page).padEnd(24)} ${totalKb.toFixed(1).padStart(6)} KB  (${scripts.length} scripts)`,
  );
}

if (failed) {
  console.error(
    `\nFirst-load JS is over the ${BUDGET_KB} KB budget. See docs/ARCHITECTURE.md (Performance budget).`,
  );
  process.exit(1);
}
