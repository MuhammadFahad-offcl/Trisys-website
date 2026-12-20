// Prints the security headers that next.config.ts sets, as "name<TAB>value" lines, for
// scripts/verify-deploy.sh. Read from lib/security-headers.ts, so the two cannot disagree.
//
// Usage: node scripts/expected-headers.mjs [--analytics]
import { runnerImport } from "vite";

const { module } = await runnerImport("./lib/security-headers.ts", { configFile: false });
const headers = module.securityHeaders({
  analytics: process.argv.includes("--analytics"),
  development: false,
});
for (const { key, value } of headers) console.log(`${key.toLowerCase()}\t${value}`);
