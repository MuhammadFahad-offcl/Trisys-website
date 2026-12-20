import type { Metadata } from "next";

import { brand, seoCopy } from "@/content/site";

type PageCopy = Readonly<{ title: string; description: string }>;

/**
 * Title, description and social tags of one page (audit items 6 and 7). A new page needs
 * an entry in `seoCopy` and one call to this. Next.js replaces nested objects such as
 * `openGraph` instead of merging them, so every page gets a complete set, including the
 * image that app/opengraph-image.tsx draws.
 */
export function pageMetadata({ title, description }: PageCopy, path?: string): Metadata {
  return {
    title,
    description,
    // The 404 page has no address of its own.
    ...(path && { alternates: { canonical: path } }),
    openGraph: {
      title,
      description,
      type: "website",
      siteName: brand.name,
      locale: "en",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: seoCopy.imageAlt }],
      ...(path && { url: path }),
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
