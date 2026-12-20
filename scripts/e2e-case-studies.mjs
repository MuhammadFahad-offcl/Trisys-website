// Builds with FEATURE_CASE_STUDIES=true and runs tests/e2e-case-studies against it
// in Docker-hosted browsers. Production and the normal build keep the flag off, so
// this is the only place the case-study filter is tested end to end.
//
// It leaves that flagged build in .next: run `npm run build` again afterwards.
//
// Usage: node scripts/e2e-case-studies.mjs [extra playwright args]
import { spawnSync } from "node:child_process";

const env = { ...process.env, FEATURE_CASE_STUDIES: "true" };
const run = (command) => {
  const { status } = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (status !== 0) process.exit(status ?? 1);
};
const args = process.argv
  .slice(2)
  .map((arg) => JSON.stringify(arg))
  .join(" ");

run("npm run build");
run("npm run check:bundle");
run(`node scripts/e2e-docker.mjs ${args}`);
