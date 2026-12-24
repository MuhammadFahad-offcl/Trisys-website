import type { Metadata, Viewport } from "next";
import { Montserrat, Source_Sans_3 } from "next/font/google";

import { Analytics } from "@/components/consent/Analytics";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileContactBar } from "@/components/layout/MobileContactBar";
import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { SmartLink } from "@/components/ui/SmartLink";
import { pageMetadata } from "@/config/metadata";
import { anchors, routes } from "@/config/site";
import { consentCopy, headerCopy, seoCopy } from "@/content/site";
import { publicEnv } from "@/lib/public-env";
import { textLinkClasses } from "@/lib/styles";

import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-montserrat",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-source-sans",
});

// Fallback for a page without its own metadata. Every page should set its own.
export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  ...pageMetadata(seoCopy.home),
};

/** Browser toolbar colour: deep navy, as in app/manifest.ts. */
export const viewport: Viewport = { themeColor: "#172c45" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${sourceSans.variable}`}
    >
      <body className="bg-canvas font-body text-on-canvas antialiased">
        <a href={`#${anchors.main}`} className="skip-link">
          {headerCopy.skipLink}
        </a>
        {/* Early in the page, so that keyboard and screen-reader users meet it first. */}
        {publicEnv.consentBanner ? (
          <ConsentBanner
            copy={consentCopy}
            privacyLink={
              <SmartLink href={routes.privacy} className={textLinkClasses}>
                {consentCopy.privacyLink}
              </SmartLink>
            }
          />
        ) : null}
        {publicEnv.analytics ? (
          <Analytics config={publicEnv.analytics} consentRequired={publicEnv.consentBanner} />
        ) : null}
        <ScrollProgress />
        <div className="flex min-h-screen flex-col">
          <Header />
          <main id={anchors.main} tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <Footer />
        </div>
        <MobileContactBar />
      </body>
    </html>
  );
}
