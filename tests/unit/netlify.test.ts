import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const script = path.resolve("scripts/netlify-ignore.mjs");
const BUILD = 1;
const SKIP = 0;

describe("netlify-ignore", () => {
  let repo: string;

  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
      cwd: repo,
      encoding: "utf8",
    }).trim();
  const commit = (...files: string[]) => {
    for (const file of files) {
      mkdirSync(path.join(repo, path.dirname(file)), { recursive: true });
      writeFileSync(path.join(repo, file), `${Math.random()}`);
    }
    git("add", "-A");
    git("-c", "commit.gpgsign=false", "commit", "-q", "-m", "change");
    return git("rev-parse", "HEAD");
  };
  const decide = (cached: string | undefined, current: string) =>
    spawnSync(process.execPath, [script], {
      cwd: repo,
      env: { ...process.env, CACHED_COMMIT_REF: cached, COMMIT_REF: current },
    }).status;

  beforeEach(() => {
    repo = mkdtempSync(path.join(tmpdir(), "netlify-ignore-"));
    git("init", "-q");
    commit("app/page.tsx");
  });
  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it.each([
    [["docs/DEPLOYMENT.md", "README.md"]],
    [[".github/workflows/ci.yml"]],
    [["tests/unit/a.test.ts", "playwright.config.ts", "vitest.config.mts"]],
  ])("skips the build for %j", (files) => {
    const before = git("rev-parse", "HEAD");
    expect(decide(before, commit(...files))).toBe(SKIP);
  });

  it.each([
    [["app/page.tsx"]],
    [["docs/DEPLOYMENT.md", "content/site.ts"]],
    [["package-lock.json"]],
    [["netlify.toml"]],
    [["next.config.ts"]],
  ])("builds for %j", (files) => {
    const before = git("rev-parse", "HEAD");
    expect(decide(before, commit(...files))).toBe(BUILD);
  });

  it("builds the first deploy, with no cached commit or the same one", () => {
    const head = commit("docs/a.md");
    expect(decide(undefined, head)).toBe(BUILD);
    expect(decide(head, head)).toBe(BUILD);
  });

  it("builds when the cached commit is unknown to git", () => {
    expect(decide("0".repeat(40), commit("docs/a.md"))).toBe(BUILD);
  });

  it("counts every commit since the last build, not only the newest", () => {
    const before = git("rev-parse", "HEAD");
    commit("app/page.tsx");
    expect(decide(before, commit("docs/a.md"))).toBe(BUILD);
  });

  it("builds a merge whose code was already built as a preview", () => {
    const main = git("rev-parse", "HEAD");
    git("switch", "-q", "-c", "feature");
    const preview = commit("app/page.tsx");
    git("switch", "-q", "--detach", main);
    git("merge", "-q", "--no-ff", "-m", "merge", preview);
    expect(decide(preview, git("rev-parse", "HEAD"))).toBe(BUILD);
  });

  it("builds when a page is moved into docs", () => {
    const before = git("rev-parse", "HEAD");
    mkdirSync(path.join(repo, "docs"));
    renameSync(path.join(repo, "app/page.tsx"), path.join(repo, "docs/page.md"));
    expect(decide(before, commit())).toBe(BUILD);
  });
});

describe("Node.js version", () => {
  it("is the same for CI, Netlify and package.json", () => {
    const major = readFileSync(".nvmrc", "utf8").trim();
    expect(readFileSync("netlify.toml", "utf8")).toContain(`NODE_VERSION = "${major}"`);
    const { engines } = JSON.parse(readFileSync("package.json", "utf8")) as {
      engines: { node: string };
    };
    expect(engines.node).toMatch(new RegExp(`^>=${major}\\.`));
  });
});
