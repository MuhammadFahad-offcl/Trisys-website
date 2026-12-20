// Starts the production build on a port, for scripts that need a running site.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");

/** Resolves once the site answers. Call `stop()` afterwards. `log` collects the server's output. */
export async function serveBuild(port, env = {}) {
  // Node directly, not through npm, so that stopping it really ends the server.
  const server = spawn(process.execPath, [next, "start", "-p", String(port)], {
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ...env },
  });
  const log = [];
  for (const stream of [server.stdout, server.stderr]) stream.on("data", (text) => log.push(text));
  const stop = () => server.kill();
  process.once("exit", stop);

  const url = `http://localhost:${port}`;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) throw new Error(`next start failed:\n${log.join("")}`);
    // Our own server, not something else that already uses the port: that one makes ours exit.
    const ready = log.join("").includes("Ready") && (await fetch(url).catch(() => undefined));
    if (ready) return { url, pid: server.pid, log, stop };
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  stop();
  throw new Error(`next start did not answer within 30 s:\n${log.join("")}`);
}
