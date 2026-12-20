// Runs the Supabase CLI for the local stack, with the version pinned in package.json.
// Where Windows Smart App Control blocks the unsigned supabase.exe, the same CLI
// version runs in a small Linux container that drives Docker Desktop instead.
//
// Usage: node scripts/supabase.mjs <supabase args>, e.g. `start`, `status -o env`
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { version } = require("supabase/package.json");
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);

const finish = ({ error, status }) => {
  if (error) console.error(error.message);
  process.exit(status ?? 1);
};

const cli = join(root, "node_modules", "supabase", "dist", "supabase.js");
const native = (cliArgs, stdio) =>
  spawnSync(process.execPath, [cli, ...cliArgs], { cwd: root, stdio });

if (native(["--version"], "ignore").status === 0) finish(native(args, "inherit"));

const image = `trisys-supabase-cli:${version}`;
if (spawnSync("docker", ["image", "inspect", image], { stdio: "ignore" }).status !== 0) {
  console.error(`Supabase CLI cannot run on this machine; building ${image} (first run only)`);
  const build = spawnSync("docker", ["build", "-q", "-t", image, "-"], {
    input: [
      "FROM docker:29-cli AS docker",
      "FROM node:24-bookworm-slim",
      "COPY --from=docker /usr/local/bin/docker /usr/local/bin/docker",
      `RUN npm install -g supabase@${version}`,
      "WORKDIR /repo",
      'ENTRYPOINT ["supabase"]',
    ].join("\n"),
    stdio: ["pipe", "ignore", "inherit"],
  });
  if (build.error || build.status !== 0) finish(build);
}

finish(
  spawnSync(
    "docker",
    // The socket lets the CLI start the stack's containers; host networking lets it
    // reach their published ports for health checks and migrations.
    [
      ...["run", "--rm", "--init", "--network", "host"],
      ...["-v", "/var/run/docker.sock:/var/run/docker.sock"],
      ...["-v", `${join(root, "supabase")}:/repo/supabase`],
      ...[image, ...args],
    ],
    { stdio: "inherit" },
  ),
);
