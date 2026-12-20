import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const script = path.resolve("scripts/launch-check.mjs");

/** A small project that is ready for launch. Each test breaks one thing. */
const READY: Record<string, string> = {
  ".gitignore": ".next/\n.env*\n",
  "content/site.ts": `export const copy = { phone: "Call us", css: "max-w-[40rem] [&_a]:x [data-reveal]" };`,
  ".next/BUILD_ID": "build",
  ".next/static/main.js": `key("0x4AAAAAAAexample")`,
  ".next/routes-manifest.json": `{"headers":[]}`,
  ".next/server/app/index.html": `<meta name="robots" content="index, follow"/>`,
  ".next/server/app/_not-found.html": `<meta name="robots" content="noindex"/>`,
  ".next/server/app/robots.txt.body":
    "User-Agent: GPTBot\nDisallow: /\n\nUser-Agent: *\nAllow: /\nDisallow: /api/\n",
};

const ENV = {
  SUPABASE_URL: "https://abc.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "placeholder-service-role",
  TURNSTILE_SECRET_KEY: "placeholder-turnstile",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAAexample",
  RESEND_API_KEY: "placeholder-resend",
  INQUIRY_NOTIFY_TO: "hello@trisys.solutions",
  INQUIRY_FROM: "TRISYS <hello@trisys.solutions>",
  IP_HASH_SALT: "a-long-random-salt-value",
  CRON_SECRET: "a-long-random-cron-secret",
  NEXT_PUBLIC_SITE_URL: "https://trisys.solutions",
  NEXT_PUBLIC_BOOKING_URL: "https://cal.com/trisys/30min",
};

describe("launch-check", () => {
  let project: string;

  beforeEach(() => {
    project = mkdtempSync(path.join(tmpdir(), "launch-check-"));
    execFileSync("git", ["init", "-q"], { cwd: project });
  });
  afterEach(() => rmSync(project, { recursive: true, force: true }));

  function write(files: Record<string, string>) {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(path.join(project, path.dirname(name)), { recursive: true });
      writeFileSync(path.join(project, name), text);
    }
  }
  function run(env: Partial<typeof ENV> = {}) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [script], {
      cwd: project,
      encoding: "utf8",
      env: { ...process.env, ...ENV, ...env },
    });
    return { status, output: stdout + stderr };
  }
  function check(files: Record<string, string> = {}, env: Partial<typeof ENV> = {}) {
    write({ ...READY, ...files });
    return run(env);
  }

  it("passes a project that is ready", () => {
    expect(check()).toEqual({ status: 0, output: "Launch check passed.\n" });
  });

  it.each([
    ["a placeholder", `const a = PLACEHOLDER("30%", "verify the figure");`, "verify the figure"],
    ["a plain legal passage", `const a = "[Governing law and place]";`, "Governing law"],
    ["a passage inside a sentence", `const a = "We keep it for [how many months].";`, "how many"],
    ["a passage over several lines", "const a = `Text [Name\nof the company]`;", "of the company"],
    ["a short marker", `const a = "[TBD]";`, "TBD"],
  ])("fails on %s in the copy", (_, code, expected) => {
    const { status, output } = check({ "content/legal.ts": code });
    expect(status).toBe(1);
    expect(output).toContain("content/legal.ts:1");
    expect(output).toContain(expected);
    expect(output).toContain("1 problems");
  });

  it("finds text written straight into a page, and ignores code", () => {
    const page = (text: string) => ({
      "app/page.tsx": `const list = [Number, String]; // [A comment here]\nexport default () => <p className="w-[2px]">${text}</p>;`,
    });
    expect(check(page("Fine")).status).toBe(0);
    expect(check(page("[Company name]")).output).toContain("app/page.tsx:2");
  });

  it("fails on the wrong domain everywhere except in tests", () => {
    const wrong = "mail hello@Trisys-Systems.com";
    expect(check({ "tests/a.test.ts": wrong }).status).toBe(0);
    const { status, output } = check({ "docs/NEW.md": `\n${wrong}` });
    expect(status).toBe(1);
    expect(output).toContain("docs/NEW.md:2");
  });

  it.each(["1x00000000000000000000AA", "3x00000000000000000000FF"])(
    "fails when the test key %s is in the build",
    (key) => {
      const { status, output } = check({ ".next/static/main.js": `key("${key}")` });
      expect(status).toBe(1);
      expect(output).toContain("Cloudflare test key in the build");
    },
  );

  it("fails on missing or unsafe variables, without printing a value", () => {
    const { status, output } = check(
      {},
      {
        RESEND_API_KEY: "",
        NEXT_PUBLIC_BOOKING_URL: "",
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
        CRON_SECRET: "too-short",
      },
    );
    expect(status).toBe(1);
    expect(output).toContain("RESEND_API_KEY: is required");
    expect(output).toContain("NEXT_PUBLIC_BOOKING_URL: is missing");
    expect(output).toContain("NEXT_PUBLIC_SITE_URL: must start with https://");
    expect(output).toContain("TURNSTILE_SECRET_KEY: is one of Cloudflare's test keys");
    expect(output).toContain("CRON_SECRET: must be at least");
    expect(output).not.toMatch(/too-short|1x0000|localhost/);
  });

  it("reads variables from .env files like the build does", () => {
    const file = { ".env.production.local": "RESEND_API_KEY=placeholder-resend\n" };
    expect(check(file, { RESEND_API_KEY: undefined }).status).toBe(0);
  });

  it.each([
    ["a page tag", { ".next/server/app/index.html": `<meta name="robots" content="noindex"/>` }],
    ["a header", { ".next/routes-manifest.json": `{"key":"X-Robots-Tag","value":"noindex"}` }],
    ["robots.txt", { ".next/server/app/robots.txt.body": "User-Agent: *\nDisallow: /\n" }],
  ])("fails when %s hides the site from search engines", (_, files) => {
    const { status, output } = check(files);
    expect(status).toBe(1);
    expect(output).toContain("Hidden from search engines (1)");
  });

  it("fails without a production build", () => {
    write(READY);
    rmSync(path.join(project, ".next"), { recursive: true });
    const { status, output } = run();
    expect(status).toBe(1);
    expect(output).toContain("npm run build");
  });
});
