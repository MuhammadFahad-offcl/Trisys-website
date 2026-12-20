import type { NextConfig } from "next";
import { formatEnvErrors, shouldRequireAllEnv, validateEnv } from "./lib/env-schema";
import { securityHeaders } from "./lib/security-headers";

// Validate environment variables when the config loads (both `next dev` and
// `next build`), so a missing or malformed value fails the build with a clear
// message instead of failing at runtime in front of a visitor.
const envResult = validateEnv(process.env, { requireAll: shouldRequireAllEnv(process.env) });
if (!envResult.ok) {
  throw new Error(formatEnvErrors(envResult.errors));
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  headers: async () => [
    {
      source: "/:path*",
      headers: securityHeaders({
        analytics: envResult.public.NEXT_PUBLIC_ANALYTICS_PROVIDER !== undefined,
        development: process.env.NODE_ENV === "development",
      }),
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
