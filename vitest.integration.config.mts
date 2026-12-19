import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Integration tests run against the local Supabase CLI stack (Phase 5).
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(new URL("./tests/setup/empty-module.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
    // No integration tests exist until Phase 5; remove this flag then.
    passWithNoTests: true,
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
