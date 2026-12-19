import type { Metadata } from "next";
import { Montserrat, Source_Sans_3 } from "next/font/google";

import { publicEnv } from "@/lib/public-env";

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

// Phase 7 replaces this with per-page metadata from typed config.
// Copy is taken verbatim from the design (title tag and footer blurb).
export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: "TRISYS — Systems & Innovation",
  description:
    "International B2B systems and AI engineering agency helping founders and COOs eliminate operational bottlenecks.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${montserrat.variable} ${sourceSans.variable}`}
    >
      <body className="bg-canvas font-body text-on-canvas antialiased">{children}</body>
    </html>
  );
}
