// Builds with every optional feature switched on (E2E_FLAGS, see build-for-tests.mjs) and
// runs tests/e2e-flags against it in Docker-hosted browsers. Production and the normal
// build keep them off, so this is where the case-study filter, the consent banner and
// analytics are tested end to end.
//
// It leaves that flagged build in .next: run `npm run build` again afterwards.
//
// Usage: node scripts/e2e-flags.mjs [extra playwright args]
import { spawnSync } from "node:child_process";

const env = { ...process.env, E2E_FLAGS: "on" };
const run = (command) => {
  const { status } = spawnSync(command, { stdio: "inherit", shell: true, env });
  if (status !== 0) process.exit(status ?? 1);
};
const args = process.argv
  .slice(2)
  .map((arg) => JSON.stringify(arg))
  .join(" ");

run("npm run build:test");
run("npm run check:bundle");
run(`node scripts/e2e-docker.mjs ${args}`);
