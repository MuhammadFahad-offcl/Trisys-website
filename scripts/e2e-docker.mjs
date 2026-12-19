// Runs the Playwright suite with browsers hosted in the official Playwright
// Docker image (same Linux browsers CI uses). The app itself still runs on this
// machine via `next start`; requires a prior `npm run build` and Docker running.
//
// Usage: node scripts/e2e-docker.mjs [extra playwright args]
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { version } = require("@playwright/test/package.json");
const port = process.env.PW_REMOTE_PORT ?? "3555";
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const name = `trisys-pw-${process.pid}`;

const docker = (args) => execFileSync("docker", args, { stdio: ["ignore", "pipe", "inherit"] });

docker([
  "run",
  "-d",
  "--rm",
  "--init",
  "--name",
  name,
  "-p",
  `${port}:${port}`,
  image,
  "/bin/sh",
  "-c",
  `npx -y playwright@${version} run-server --port ${port} --host 0.0.0.0`,
]);

let status = 1;
try {
  // Wait until the run-server accepts connections.
  const deadline = Date.now() + 120_000;
  for (;;) {
    const logs = spawnSync("docker", ["logs", name], { encoding: "utf8" });
    if (`${logs.stdout}${logs.stderr}`.includes("Listening on")) break;
    if (Date.now() > deadline) throw new Error("Playwright run-server did not start in 120s");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  // One quoted command string: passing args alongside shell:true is deprecated in Node.
  const args = process.argv
    .slice(2)
    .map((arg) => JSON.stringify(arg))
    .join(" ");
  const result = spawnSync(`npx playwright test ${args}`, {
    stdio: "inherit",
    shell: true,
    env: { ...process.env, PW_REMOTE_WS_ENDPOINT: `ws://127.0.0.1:${port}/` },
  });
  status = result.status ?? 1;
} finally {
  spawnSync("docker", ["stop", name], { stdio: "ignore" });
}
process.exit(status);
