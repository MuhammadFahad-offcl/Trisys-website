import type { MetadataRoute } from "next";

import { brand, seoCopy } from "@/content/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: seoCopy.home.title,
    short_name: brand.name,
    description: seoCopy.home.description,
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#172c45",
    // Made by scripts/generate-icons.mjs.
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
