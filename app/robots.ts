import type { MetadataRoute } from "next";

import { publicEnv } from "@/lib/public-env";

/** Vercel already keeps preview deployments out of search engines. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/"] },
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
