// Netlify's `ignore` command (netlify.toml). Exit 0 skips the build, 1 runs it.
//
// The build is skipped only when every changed file is on the list below. Anything
// unexpected (no cached commit, unknown commit, git error) builds: a needless deploy costs
// 15 credits, but a wrongly skipped one leaves the old site online.
//
// Netlify runs this with Node.js 18 and before `npm install`: no dependencies here.
import { execFileSync } from "node:child_process";

/** Files that cannot change what is deployed. */
const IRRELEVANT = [
  /^(docs|tests|design|supabase|\.github)\//,
  /\.md$/,
  /^(playwright(\.inquiry)?|vitest(\.integration)?)\.config\.m?ts$/,
  /^(lighthouserc\.json|eslint\.config\.mjs|\.env\.example|\.gitattributes|\.gitignore)$/,
  /^\.prettier(rc\.json|ignore)$/,
];

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

// --no-renames lists both paths, so that moving a page into docs/ still counts.
const relevantChanges = (from, to) =>
  git("diff", "--name-only", "--no-renames", "-z", from, to)
    .split("\0")
    .filter((file) => file && !IRRELEVANT.some((pattern) => pattern.test(file)));

function reasonToBuild() {
  const { CACHED_COMMIT_REF: cached, COMMIT_REF: commit } = process.env;
  // Netlify sets both to the same commit when a build has no cache, which includes the first
  // deploy and "Clear cache and deploy site". A plain `git diff` would call that "no changes".
  if (!cached || !commit || cached === commit) return "no earlier build to compare with";
  // The cached commit can be a deploy preview of the same code, which says nothing about
  // production. The merge's own changes (against its first parent) decide as well.
  const changed = [...relevantChanges(cached, commit), ...relevantChanges(`${commit}^1`, commit)];
  return changed[0] && `${changed[0]} changed`;
}

let reason;
try {
  reason = reasonToBuild();
} catch (error) {
  reason = `git could not compare the commits (${error.status ?? error.message})`;
}
console.log(reason ? `Building: ${reason}` : "Skipping: only docs, tests or tooling changed");
process.exit(reason ? 1 : 0);
