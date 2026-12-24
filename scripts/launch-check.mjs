// Is the site ready for the public? Exits 1 and lists every reason why not.
//
// Reads the source, the environment and the production build, so run `npm run build` with
// the production variables first (docs/DEPLOYMENT.md → Launch check). It never prints the
// value of a variable. It is expected to fail until the real content exists.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import ts from "typescript";

import { TURNSTILE_TEST_KEY, validateEnv } from "../lib/env-schema.ts";

/** Where visible text lives. `server/` is left out: "[ACTION NEEDED]" there is an email subject. */
const COPY_FILES = /^(app|components|config|content|hooks|lib)\/.*\.tsx?$/;
/** "[Governing law]", "[TBD]" or "[how long …]", but not "max-w-[40rem]" or "[data-reveal]". */
const BRACKETED = /\[(?:\p{Lu}[^\]]+|[^\]\s]+\s[^\]]*)\]/u;

const WRONG_DOMAIN = "trisys-systems.com";
/** Files that name the wrong domain on purpose. Everything else, new documents too, is checked. */
const MAY_NAME_WRONG_DOMAIN = [
  /^tests\//,
  // The original design, kept as delivered.
  /^design\/design_final\.html$/,
  // These say that the domain is wrong.
  /^docs\/(ARD|MASTER_PROMPT)\.md$/,
  /^scripts\/launch-check\.mjs$/,
];

const BUILD = ".next";
const BUILD_APP = join(BUILD, "server", "app");
/** Next.js marks its own error pages noindex, which is right. */
const ERROR_PAGES = /^_(not-found|global-error)\b/;

const problems = new Map();
const report = (check, detail) => problems.set(check, [...(problems.get(check) ?? []), detail]);
const read = (file) => readFileSync(file, "utf8");
const shorten = (text) => {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 90 ? `${line.slice(0, 89)}…` : line;
};

/** Every file in Git plus new ones, without what .gitignore excludes. */
const sourceFiles = execFileSync("git", ["ls-files", "-z", "-co", "--exclude-standard"], {
  encoding: "utf8",
})
  .split("\0")
  .filter((file) => file && existsSync(file));

function checkCopy(file) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const at = (node) => {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    return `${file}:${line + 1}`;
  };
  const visit = (node) => {
    if (ts.isCallExpression(node) && node.expression.getText() === "PLACEHOLDER") {
      // Not looked into: its text is often in brackets too and would be listed twice.
      const [value, reason] = node.arguments;
      report("Placeholder copy", `${at(node)}  ${shorten((reason ?? value ?? node).getText())}`);
      return;
    }
    const isText =
      ts.isStringLiteralLike(node) || ts.isTemplateExpression(node) || ts.isJsxText(node);
    if (isText && BRACKETED.test(node.getText())) {
      report("Text in square brackets", `${at(node)}  ${shorten(node.getText())}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

function checkDomain(file) {
  if (MAY_NAME_WRONG_DOMAIN.some((pattern) => pattern.test(file))) return;
  read(file)
    .split("\n")
    .forEach((line, index) => {
      if (line.toLowerCase().includes(WRONG_DOMAIN)) {
        report(`Wrong domain (${WRONG_DOMAIN})`, `${file}:${index + 1}`);
      }
    });
}

/** The variables as `next build` sees them: later files win, the real environment beats all. */
function loadEnv() {
  const files = [".env", ".env.production", ".env.local", ".env.production.local"];
  const fromFiles = files.filter(existsSync).map((file) => parseEnv(read(file)));
  return Object.assign({}, ...fromFiles, process.env);
}

function checkEnv(env) {
  const check = "Environment variables";
  const result = validateEnv(env, { requireAll: true });
  if (!result.ok) result.errors.forEach((error) => report(check, error));
  // The site works without it, but then nothing offers the calendar after an inquiry.
  if (!env.NEXT_PUBLIC_BOOKING_URL?.trim()) {
    report(check, "NEXT_PUBLIC_BOOKING_URL: is missing");
  }
  if (env.NEXT_PUBLIC_SITE_URL && !env.NEXT_PUBLIC_SITE_URL.startsWith("https://")) {
    report(check, "NEXT_PUBLIC_SITE_URL: must start with https://");
  }
}

function checkBuild() {
  if (!existsSync(join(BUILD, "BUILD_ID")) || !existsSync(BUILD_APP)) {
    report("Production build", "there is none: run `npm run build` first");
    return;
  }
  const files = (dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name));

  const withTestKey = [...files(join(BUILD, "static")), ...files(join(BUILD, "server"))].filter(
    (file) => /\.(js|html|rsc|json)$/.test(file) && TURNSTILE_TEST_KEY.test(read(file)),
  );
  if (withTestKey.length > 0) {
    report(
      "Cloudflare test key in the build",
      `${withTestKey[0]} and ${withTestKey.length - 1} more: the spam check lets everyone through`,
    );
  }

  const noindex = "Hidden from search engines";
  for (const file of files(BUILD_APP).filter((name) => name.endsWith(".html"))) {
    const page = file.slice(BUILD_APP.length + 1).replaceAll("\\", "/");
    if (ERROR_PAGES.test(page)) continue;
    const robots = read(file).match(/<meta[^>]+name="(?:robots|googlebot)"[^>]*>/gi) ?? [];
    if (robots.some((tag) => /noindex|content="none"/i.test(tag))) {
      report(noindex, `${page} has a noindex tag`);
    }
  }
  const manifest = join(BUILD, "routes-manifest.json");
  if (existsSync(manifest) && /x-robots-tag/i.test(read(manifest))) {
    report(noindex, "next.config.ts sends an X-Robots-Tag header");
  }
  const robotsTxt = join(BUILD_APP, "robots.txt.body");
  if (!existsSync(robotsTxt)) {
    report(noindex, "robots.txt is missing from the build");
  } else if (blocksEveryone(read(robotsTxt))) {
    report(noindex, "robots.txt disallows the whole site for all crawlers");
  }
}

/** True when the group for `User-agent: *` has `Disallow: /`. */
function blocksEveryone(robotsTxt) {
  return robotsTxt.split(/\n\s*\n/).some((group) => {
    return /^user-agent:\s*\*\s*$/im.test(group) && /^disallow:\s*\/\s*$/im.test(group);
  });
}

for (const file of sourceFiles) {
  if (COPY_FILES.test(file)) checkCopy(file);
  if (!/\.(png|ico|ttf|woff2?|jpe?g|webp|avif|pdf)$/i.test(file)) checkDomain(file);
}
checkEnv(loadEnv());
checkBuild();

if (problems.size === 0) {
  console.log("Launch check passed.");
  process.exit(0);
}
let total = 0;
for (const [check, details] of problems) {
  console.error(`\nFAIL  ${check} (${details.length})`);
  for (const detail of details) console.error(`      ${detail}`);
  total += details.length;
}
console.error(`\nNot ready for launch: ${total} problems. See docs/DEPLOYMENT.md → Launch check.`);
process.exit(1);
