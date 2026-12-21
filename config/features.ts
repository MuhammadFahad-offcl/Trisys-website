import "server-only";

import { getServerEnv } from "@/server/env";

/**
 * Feature flags (master prompt §2A). Read on the server at build time, so the
 * static pages are generated with the flags baked in; no flag reaches the browser.
 */
export interface Features {
  /** Placeholder case studies (owner Q3): keep false in production until real ones exist. */
  caseStudies: boolean;
  /** "Who we are" team section (owner Q8): false until names and photos are supplied. */
  team: boolean;
  /** Impact statistics: false until every figure is verified with real client data (ARD §9). */
  impact: boolean;
}

export function getFeatures(): Features {
  const env = getServerEnv();
  return {
    caseStudies: env.FEATURE_CASE_STUDIES,
    team: env.FEATURE_TEAM,
    impact: env.FEATURE_IMPACT,
  };
}
