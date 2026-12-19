import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // `server-only` throws outside the React Server bundle; unit tests run
      // server modules directly, so swap it for an empty module.
      "server-only": fileURLToPath(new URL("./tests/setup/empty-module.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["./tests/setup/vitest.setup.ts"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      // App Router files (pages, layouts, route handlers) are covered by
      // Playwright and integration tests rather than unit tests.
      include: [
        "lib/**/*.{ts,tsx}",
        "server/**/*.{ts,tsx}",
        "hooks/**/*.{ts,tsx}",
        "components/**/*.{ts,tsx}",
        "content/**/*.ts",
        "config/**/*.ts",
      ],
      exclude: ["**/*.d.ts", "**/types.ts"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
        "lib/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
        "server/**": { lines: 90, functions: 90, branches: 90, statements: 90 },
      },
    },
  },
});
