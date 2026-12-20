import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/public-env";

/**
 * Crawlers that only collect text to train AI models. They bring no visitors and cost Netlify
 * credits. Search engines and AI assistants that link to their sources stay welcome. This is a
 * request, not a lock: for a crawler that ignores it, see docs/DEPLOYMENT.md.
 */
const AI_TRAINING_CRAWLERS = [
  "GPTBot",
  "ClaudeBot",
  "CCBot",
  "Google-Extended",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "Bytespider",
];

/** Netlify already keeps deploy previews out of search engines (X-Robots-Tag: noindex). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/"] },
      { userAgent: AI_TRAINING_CRAWLERS, disallow: "/" },
    ],
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
