// Finds dead links. Opens every page that the site links to or lists in its sitemap, and
// checks that each address answers 200 and each #anchor exists on the page it points to.
//
// Usage: node scripts/check-links.mjs [url] [--external]
//   Without a url it starts the production build in .next itself.
//   --external also opens the links to other sites. Not in CI, where another site's
//   bad day would fail our build; run it after a deploy.
import { serveBuild } from "./serve-build.mjs";

const args = process.argv.slice(2);
const external = args.includes("--external");
const given = args.find((arg) => !arg.startsWith("--"));
const server = given ? undefined : await serveBuild(3300);
const base = new URL(given ?? server.url);

const MISSING_PAGE = "/check-links-no-such-page";
const TIMEOUT_MS = 15_000;
/** The 404 page is checked as well, through an address that does not exist. */
const expectedStatus = (path) => (path === MISSING_PAGE ? 404 : 200);
const problems = new Set();
const pages = new Map();
const statuses = new Map();
const externalLinks = new Map();

const get = (url) =>
  fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "User-Agent": "link-check" } });
const decode = (text) =>
  text.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'");

/** Opens a page once. Returns its ids and links. */
async function open(path) {
  if (pages.has(path)) return pages.get(path);
  const response = await get(new URL(path, base));
  // Scripts contain the page a second time as data, which must not count as its content.
  const html = (await response.text()).replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, "$1");
  const page = {
    status: response.status,
    isHtml: response.headers.get("content-type")?.includes("text/html") ?? false,
    ids: new Set([...html.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => decode(id))),
    links: [...html.matchAll(/<(a|link|img|script)\b[^>]*?\s(?:href|src)="([^"]*)"/g)].map(
      ([, tag, target]) => ({ tag, target: decode(target) }),
    ),
    // Without an address an <a> does nothing.
    linksWithoutHref: (html.match(/<a\b(?![^>]*\shref=)[^>]*>/g) ?? []).length,
  };
  pages.set(path, page);
  return page;
}

async function statusOf(path) {
  if (!statuses.has(path)) {
    const response = await get(new URL(path, base));
    await response.arrayBuffer();
    statuses.set(path, response.status);
  }
  return statuses.get(path);
}

async function checkLink(from, { tag, target }, queue) {
  const fail = (reason) => problems.add(`${from}: ${target || '""'} ${reason}`);
  if (tag === "a" && (target === "" || target === "#")) return fail("leads nowhere");
  if (target.startsWith("mailto:")) {
    if (!/^mailto:[^\s@]+@[^\s@]+\.[^\s@?]+(\?.*)?$/.test(target)) fail("is not an email address");
    return;
  }
  let url;
  try {
    url = new URL(target, new URL(from, base));
  } catch {
    return fail("is not a valid address");
  }
  if (!/^https?:$/.test(url.protocol)) return fail("is not a web address");
  // The canonical link names the public domain, also on a preview: check the same path here.
  const isOurs = url.origin === base.origin || (tag === "link" && url.hostname === siteHost);
  if (!isOurs) {
    if (url.protocol === "http:") fail("is not HTTPS");
    if (tag === "a") externalLinks.set(url.href, from);
    return;
  }
  const path = url.pathname + url.search;
  if (tag !== "a") {
    const status = await statusOf(path);
    if (status !== 200) fail(`answers ${status}`);
    return;
  }
  const page = await open(path);
  if (page.status !== expectedStatus(path)) return fail(`answers ${page.status}`);
  const id = decodeURIComponent(url.hash.slice(1));
  if (id && !page.ids.has(id)) fail("points to a place that does not exist on the page");
  if (page.isHtml) queue.add(path);
}

let siteHost;
try {
  const sitemap = await get(new URL("/sitemap.xml", base));
  const listed = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, address]) => new URL(decode(address)),
  );
  if (listed.length === 0) problems.add("/sitemap.xml: lists no pages");
  siteHost = listed[0]?.hostname;

  // A Set can grow while it is being walked, so new pages are visited too.
  const queue = new Set(["/", ...listed.map(({ pathname }) => pathname), MISSING_PAGE]);
  for (const path of queue) {
    const page = await open(path);
    const expected = expectedStatus(path);
    if (page.status !== expected) problems.add(`${path}: answers ${page.status}, not ${expected}`);
    if (page.linksWithoutHref > 0) {
      problems.add(`${path}: ${page.linksWithoutHref} links have no address`);
    }
    for (const link of page.links) await checkLink(path, link, queue);
  }
  for (const [href, from] of externalLinks) {
    if (!external) {
      console.log(`not opened  ${href}  (on ${from})`);
      continue;
    }
    const response = await get(href).catch((error) => ({ ok: false, status: error.name }));
    // Many sites refuse scripts with these; that says nothing about the link.
    if ([401, 403, 405, 429].includes(response.status)) {
      console.log(`check by hand  ${href}  (answers ${response.status})`);
    } else if (!response.ok) {
      problems.add(`${from}: ${href} answers ${response.status}`);
    }
  }
} finally {
  server?.stop();
}

const links = [...pages.values()].reduce((sum, page) => sum + page.links.length, 0);
console.log(`${pages.size} pages, ${links} links and files, ${externalLinks.size} external links.`);
if (problems.size > 0) {
  for (const problem of problems) console.error(`FAIL  ${problem}`);
  process.exit(1);
}
console.log("No dead links.");
process.exit(0);
