// What one visit to a page costs in requests and bytes, for the credit budget in
// docs/DEPLOYMENT.md. Needs `npm run build:test` and Google Chrome.
//
// Counts what our server sends, headers included. Cloudflare's files are listed apart,
// because they do not use our bandwidth.
import { chromium } from "@playwright/test";

import { serveBuild } from "./serve-build.mjs";

const PAGES = ["/", "/privacy"];
const server = await serveBuild(3500);
const browser = await chromium.launch({ channel: "chrome" });

/** Loads the page, scrolls to the end and adds up every response. */
async function visit(page, client, load) {
  const responses = new Map();
  const onResponse = ({ requestId, response, type }) =>
    responses.set(requestId, { url: response.url, status: response.status, type, bytes: 0 });
  const onFinished = ({ requestId, encodedDataLength }) => {
    const entry = responses.get(requestId);
    if (entry) entry.bytes = encodedDataLength;
  };
  // Answers from the browser's own cache never reach the server.
  const cached = new Set();
  const rememberCached = ({ requestId }) => cached.add(requestId);
  client.on("Network.requestServedFromCache", rememberCached);
  client.on("Network.responseReceived", onResponse);
  client.on("Network.loadingFinished", onFinished);
  await load();
  await page.waitForLoadState("networkidle");
  // The form loads its validation and the spam check when it comes near.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(3000);
  client.off("Network.requestServedFromCache", rememberCached);
  client.off("Network.responseReceived", onResponse);
  client.off("Network.loadingFinished", onFinished);
  return [...responses].filter(([id]) => !cached.has(id)).map(([, entry]) => entry);
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const summarise = (entries) => {
  const groups = {};
  for (const { type, bytes } of entries) {
    groups[type] ??= { requests: 0, bytes: 0 };
    groups[type].requests++;
    groups[type].bytes += bytes;
  }
  const total = entries.reduce((sum, { bytes }) => sum + bytes, 0);
  return Object.fromEntries(
    [...Object.entries(groups), ["Total", { requests: entries.length, bytes: total }]].map(
      ([type, { requests, bytes }]) => [type, { requests, size: kb(bytes) }],
    ),
  );
};

try {
  for (const path of PAGES) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const client = await context.newCDPSession(page);
    await client.send("Network.enable");
    const visits = {
      "first visit": () => page.goto(server.url + path),
      // A link to the page, not the reload button, which asks for every file again.
      "repeat visit": async () => {
        await page.goto("about:blank");
        await page.goto(server.url + path);
      },
    };
    for (const [name, load] of Object.entries(visits)) {
      const entries = await visit(page, client, load);
      const ours = entries.filter(({ url }) => url.startsWith(server.url));
      console.log(`\n${path}, ${name}`);
      console.table(summarise(ours));
      for (const { url, bytes, status } of ours.sort((a, b) => b.bytes - a.bytes).slice(0, 20)) {
        console.log(`  ${kb(bytes).padStart(9)}  ${status}  ${url.slice(server.url.length)}`);
      }
      console.log(`  Other sites: ${entries.length - ours.length} requests`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.stop();
}
process.exit(0);
