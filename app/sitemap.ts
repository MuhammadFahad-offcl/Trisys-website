import type { MetadataRoute } from "next";

import { routes } from "@/config/site";
import { publicEnv } from "@/lib/public-env";

/** Every public page. A page added to `routes` is listed automatically. */
export default function sitemap(): MetadataRoute.Sitemap {
  return Object.values(routes).map((path) => ({ url: new URL(path, publicEnv.siteUrl).href }));
}
