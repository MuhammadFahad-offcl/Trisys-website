import { areasServed, brand, seoCopy } from "@/content/site";
import { publicEnv } from "@/lib/public-env";

/**
 * Who TRISYS is, for search engines (ARD §8.3). No address, phone or rating: only facts
 * that are on the page. Add the registered name and address here once they exist.
 */
export function organizationJsonLd(siteUrl = publicEnv.siteUrl) {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": `${siteUrl}/#organization`,
    name: brand.name,
    description: seoCopy.home.description,
    url: siteUrl,
    logo: `${siteUrl}/icon-512.png`,
    image: `${siteUrl}/opengraph-image`,
    email: brand.email,
    areaServed: areasServed,
  };
}
