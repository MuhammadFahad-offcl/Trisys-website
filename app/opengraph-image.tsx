import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { brand, heroCopy, seoCopy } from "@/content/site";

/** Preview card for shared links (audit item 7), drawn once at build time. */
export const alt = seoCopy.imageAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same values as the tokens in globals.css, which this renderer cannot read.
const NAVY = "#172c45";
const GOLD = "#c3993c";
const WHITE = "#ffffff";
const OUTLINE = "#c4c6ce";

// The renderer reads TTF but not the WOFF2 files that next/font serves. Read while the
// module loads, because waiting for it would make Next.js draw the image on every request.
const montserrat = readFileSync(join(process.cwd(), "assets/fonts/Montserrat-Bold.ttf"));

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: NAVY,
        color: WHITE,
        borderBottom: `16px solid ${GOLD}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <svg width="90" height="78" viewBox="0 0 120 104">
          <polygon points="0,104 42,31 56,55 28,104" fill={WHITE} />
          <polygon points="48,21 60,0 106,80 78,80" fill={WHITE} />
          <polygon points="36,104 50,80 106,80 120,104" fill={WHITE} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 44, letterSpacing: 8 }}>{brand.name}</div>
          <div style={{ fontSize: 20, letterSpacing: 4, color: OUTLINE }}>{brand.tagline}</div>
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 68, lineHeight: 1.15, letterSpacing: -1 }}>
        {heroCopy.heading}
      </div>
      <div style={{ display: "flex", fontSize: 28, color: GOLD }}>{brand.email.split("@")[1]}</div>
    </div>,
    { ...size, fonts: [{ name: "Montserrat", data: montserrat, weight: 700, style: "normal" }] },
  );
}
